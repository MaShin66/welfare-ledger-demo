import { ArrowLeft, ArrowRight, Check, CircleAlert, FileUp, ListChecks, Monitor, Play, RefreshCw, Save, ShieldCheck } from 'lucide-react'
import { categoryFor, formatMoney, isConfirmed, matchesEntry } from './data'
import { resultGroups } from './workflow'
import { Badge, Callout, PageHeading } from './ui'

const METHODS = [
  { id: 'bulk', name: '공식 일괄 등록', description: '공식 기능을 사용할 수 있을 때 등록용 파일로 입력합니다.', icon: FileUp },
  { id: 'screen', name: '담당자 PC 화면 입력', description: '담당자 PC에서 거래를 한 줄씩 입력하는 방식입니다.', icon: Monitor },
]

function Simulation({ row, settings, active, method, retrying }) {
  const category = categoryFor(row?.classification.categoryId)
  const vendor = settings.vendors.find(item => item.id === row?.classification.vendorId)
  return <div className="simulation">
    <div className="simulation-bar"><span className="window-dots"><i /><i /><i /></span><strong>희망이음 입력 시연</strong><span className="simulation-tag">가상 화면</span></div>
    <div className="simulation-body">
      <div className="simulation-title"><span className="sample-icon"><ListChecks size={19} /></span><div><h3>{method === 'bulk' ? '일괄 등록 자료 확인' : '회계 거래 입력'}</h3>
        <p>실제 화면과 다른 가상 화면</p></div></div>
      {retrying && <div className="simulation-retry"><RefreshCw size={15} className="spin" /> 저장 버튼을 누르기 전에 화면 응답이 늦어, 입력한 내용을 지우고 이 거래를 다시 넣는 중입니다 (저장 여부가 불분명하면 기록을 먼저 확인합니다)</div>}
      <div className={'simulation-form ' + (active && row ? 'typing' : '')} key={(row?.id ?? 'empty') + (retrying ? '-retry' : '')}>
        <div><span>거래일</span><strong>{row?.date || '—'}</strong></div>
        <div><span>입출금 / 금액</span><strong>{row ? (row.deposit ? '입금 ' : '출금 ') + formatMoney(row.deposit || row.withdrawal) + '원' : '—'}</strong></div>
        <div><span>적요</span><strong>{row?.memo || '—'}</strong></div>
        <div><span>거래처</span><strong>{vendor?.name || '—'}</strong></div>
        <div><span>예산과목</span><strong>{category?.item || '—'}</strong></div>
        <div><span>사업 / 재원</span><strong>{row ? row.classification.project + ' / ' + row.classification.fund : '—'}</strong></div>
      </div>
    </div>
  </div>
}

export default function Run({ job, settings, ledger, method, manualSave, setOption, start, save, go, showReport }) {
  const { batch, run } = job
  const active = run?.phase === 'running'
  const waiting = run?.phase === 'approval'
  const done = run?.phase === 'done'
  const total = batch.rows.length
  const processed = run?.results.length || 0
  const percent = Math.round(processed / total * 100)
  const pending = batch.rows.filter(row => !isConfirmed(row.classification)).length
  const already = batch.rows.filter(row => ledger.some(entry => matchesEntry(entry, row))).length
  const entries = (run?.results || []).map((result, index) => ({ row: batch.rows[index], result }))
  const lastForm = entries.findLast(entry => ['ready', 'registered'].includes(entry.result.status))
  const groups = run ? resultGroups(job) : null
  const activeMethod = run?.method ?? method
  const retryRow = active && run?.retryWait > 0 ? batch.rows.find(row => row.id === run.retrying) : null
  const retriedCount = (run?.results || []).filter(result => result.retried).length
  return <>
    <PageHeading eyebrow="희망이음 입력 시연" title="회계 거래를 자동 입력합니다" action={
      <button className="btn" disabled={active || waiting} onClick={() => go(3)}><ArrowLeft size={16} /> 분류 확인</button>
    }>확인된 거래를 입력하고, 같은 거래가 이미 등록되어 있으면 건너뜁니다.</PageHeading>
    {!run && <section className="panel method-panel">
      <div className="panel-head"><div><h2>입력 방식 선택</h2><p>공식 일괄 등록을 먼저 검토하고, 이용이 어려우면 담당자 PC에서 입력합니다. 두 방식 모두 가상 시연입니다.</p></div></div>
      <div className="method-grid">
        {METHODS.map(({ id, name, description, icon: Icon }, index) => <label className={'method ' + (id === method ? 'selected' : '')} key={id}>
          <input type="radio" name="method" checked={id === method} onChange={() => setOption('method', id)} />
          <span className="sample-icon"><Icon size={19} /></span><span><strong>{name}</strong><small>{description}</small></span><span className="method-order">{index + 1}순위</span>
        </label>)}
      </div>
      <div className="action-bar">
        <label className="check-label"><input type="checkbox" checked={manualSave} onChange={event => setOption('manualSave', event.target.checked)} /> 저장은 담당자 확인 후</label>
        <button className="btn primary" onClick={start}><Play size={16} /> 자동 입력 시작</button>
      </div>
    </section>}
    {!run && (pending > 0 || already > 0) && <Callout icon={ShieldCheck}>시작 전 확인 · 이미 등록된 거래 {already}건, 분류 미확인 {pending}건</Callout>}
    {run && <section className="panel progress-panel">
      <div className="progress-head"><div><h2>{active ? '거래를 처리하고 있습니다' : waiting ? '입력 내용을 확인해 주세요' : '거래 처리를 마쳤습니다'}</h2>
        <p>{processed} / {total}건 처리 · {METHODS.find(item => item.id === activeMethod).name}</p></div><strong>{percent}<small>%</small></strong></div>
      <progress value={processed} max={total} aria-label="자동 입력 진행률" />
      <div className="progress-counts">
        <span><i className="green-dot" />{run.manualSave && !done ? '저장 대기' : '등록'} {groups.ready.count + groups.registered.count}건</span>
        <span><i className="gray-dot" />건너뜀 {groups.duplicate.count + groups.unreviewed.count}건</span>
        <span><i className="red-dot" />실패 {groups.failed.count}건</span>
        {retriedCount > 0 && <span><i className="violet-dot" />응답 지연 후 재입력 {retriedCount}건</span>}
      </div>
    </section>}
    <div className="run-grid">
      <Simulation row={retryRow || lastForm?.row} settings={settings} active={active} method={activeMethod} retrying={!!retryRow} />
      <section className="panel activity">
        <div className="panel-head"><div><h2>최근 처리 내역</h2><p>입력 화면과 함께 처리 결과를 확인하세요.</p></div></div>
        {entries.length === 0 ? <div className="activity-empty"><Monitor size={23} /><span>자동 입력을 시작하면 표시됩니다.</span></div> :
          <ol>{entries.slice(-5).reverse().map(({ row, result }) => <li key={row.id}>
            <span className={'activity-icon ' + result.status}>{result.status === 'failed' ? <CircleAlert size={15} /> : <Check size={15} />}</span>
            <div><strong>{row.memo}</strong><small>{result.message}</small></div><Badge result status={result.status} />
          </li>)}</ol>}
      </section>
    </div>
    {waiting && <div className="panel action-bar finish-bar"><span><strong>{groups.ready.count}건을 저장할 수 있습니다.</strong> 확인 후 가상 장부에 반영하세요.</span>
      <button className="btn primary" onClick={save}><Save size={16} /> 확인하고 저장</button></div>}
    {done && <div className="panel action-bar finish-bar"><span>등록 결과를 통장 합계와 대조하세요.</span><button className="btn primary" onClick={showReport}>결과 검수 <ArrowRight size={16} /></button></div>}
  </>
}
