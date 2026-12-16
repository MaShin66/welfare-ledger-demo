import { useState } from 'react'
import { ArrowDownToLine, ArrowRight, CheckCircle2, CircleAlert, ClipboardCheck, FileUp, MinusCircle, RotateCw } from 'lucide-react'
import { formatMoney, ledgerEntry, matchesEntry, summarize } from './data'
import { downloadReport } from './files'
import { resultGroups } from './workflow'
import { AmountCells, Badge, Callout, PageHeading } from './ui'

export default function Report({ job, settings, go, showWorkflow, retryFailed }) {
  const [filter, setFilter] = useState('all')
  if (job?.run?.phase !== 'done') return <>
    <PageHeading eyebrow="결과 검수" title="검수 리포트">현재 계좌의 입력이 끝나면 등록 결과와 통장 합계를 확인할 수 있습니다.</PageHeading>
    <section className="panel empty-report"><span className="sample-icon"><ClipboardCheck size={23} /></span><h2>완료된 입력이 없습니다</h2>
      <button className="btn primary" onClick={showWorkflow}>거래내역 처리로 <ArrowRight size={16} /></button></section>
  </>
  const { batch, run } = job
  const groups = resultGroups(job)
  const totals = summarize(batch.rows)
  const skippedCount = groups.duplicate.count + groups.unreviewed.count
  const reportRows = [
    ['통장 합계', totals, 'baseline'],
    ['이번에 등록한 합계', groups.registered, 'registered'],
    ['차이 (통장 − 이번 등록)', { deposit: totals.deposit - groups.registered.deposit, withdrawal: totals.withdrawal - groups.registered.withdrawal }, 'difference'],
    ['↳ 이미 등록된 중복', groups.duplicate, 'breakdown'],
    ['↳ 분류 확인 전', groups.unreviewed, 'breakdown'],
    ['↳ 입력 실패', groups.failed, 'breakdown'],
    ['이유를 확인하지 못한 금액', {
      deposit: totals.deposit - groups.registered.deposit - groups.duplicate.deposit - groups.unreviewed.deposit - groups.failed.deposit,
      withdrawal: totals.withdrawal - groups.registered.withdrawal - groups.duplicate.withdrawal - groups.unreviewed.withdrawal - groups.failed.withdrawal,
    }, 'reconciled'],
  ]
  const results = batch.rows.map((row, index) => ({ row, ...run.results[index] }))
  const leftover = reportRows[reportRows.length - 1][1]
  const reconciled = leftover.deposit === 0 && leftover.withdrawal === 0
  const retried = run.results.filter(result => result.retried).length
  const recovered = run.results.filter(result => result.recovered).length
  const breaks = batch.balanceBreaks || []
  const noBalance = batch.rows.every(row => row.balance == null)
  const registeredRows = batch.rows.filter((row, index) => run.results[index].status === 'registered')
  const doubleSaved = registeredRows.filter((row, index) => registeredRows.findIndex(other => matchesEntry(ledgerEntry(other), row)) !== index).length
  const sourceOk = batch.rejected.length === 0 && breaks.length === 0 && !noBalance
  const checks = [
    [sourceOk, sourceOk ? '원본 엑셀의 모든 줄을 읽었고, 잔액도 빠짐없이 이어짐'
      : batch.rejected.length > 0 ? '원본에서 읽지 못한 줄 ' + batch.rejected.length + '개 — 원본을 확인해야 함'
      : noBalance ? '잔액 열이 없어 빠진 줄을 확인할 수 없음' : '잔액이 이어지지 않는 줄 ' + breaks.length + '개 — 빠진 거래 확인 필요'],
    [reconciled && sourceOk, '읽은 거래 합계 = 등록 + 중복 + 확인 전 + 실패 (이유를 모르는 금액 0원)'],
    [doubleSaved === 0, doubleSaved === 0 ? '같은 거래를 두 번 저장하지 않음 (이미 있던 ' + groups.duplicate.count + '건은 건너뜀)' : '같은 거래가 ' + doubleSaved + '번 더 저장됨'],
    [groups.unreviewed.count === 0, groups.unreviewed.count === 0 ? '저장한 거래는 모두 관·항·목·사업·재원을 확인함' : '분류 확인 전 ' + groups.unreviewed.count + '건 — 분류를 정한 뒤 다시 입력'],
    [groups.failed.count === 0, groups.failed.count === 0 ? '입력 실패 0건' + (recovered ? ' (실패 ' + recovered + '건 다시 입력해 저장)' : '') : '입력 실패 ' + groups.failed.count + '건 — 사유 확인 후 다시 입력', groups.failed.count > 0],
    ...(retried > 0 ? [[true, '저장 전 화면 응답이 늦었던 ' + retried + '건은 다시 입력해 저장']] : []),
  ]
  const allOk = checks.every(([ok]) => ok)
  const visible = results.filter(item => filter === 'all' || item.status === filter ||
    (filter === 'skipped' && ['duplicate', 'unreviewed'].includes(item.status)))
  return <>
    <PageHeading eyebrow="입력 완료 · 결과 검수" title="통장과 등록 결과 대조"
      action={<button className="btn primary" onClick={() => downloadReport(job, settings)}><ArrowDownToLine size={17} /> 검수 결과 내려받기 (엑셀로 열기)</button>}>
      {batch.name} · 거래 {batch.rows.length}건
    </PageHeading>
    <div className="stats-grid">
      {[
        ['등록', groups.registered.count, '가상 장부에 저장', CheckCircle2, 'success'],
        ['건너뜀', skippedCount, '중복 ' + groups.duplicate.count + '건 · 분류 미확인 ' + groups.unreviewed.count + '건', MinusCircle, 'neutral'],
        ['실패', groups.failed.count, '확인 후 재입력 대상', CircleAlert, 'danger'],
      ].map(([label, count, detail, Icon, tone]) => <div key={label} className="panel stat">
        <span className={'stat-icon ' + tone}><Icon size={19} /></span><div><span>{label}</span><strong>{count}<small>건</small></strong><p>{detail}</p></div></div>)}
    </div>
    <section className="panel">
      <div className="panel-head"><div><h2>이번 파일 처리 결과 체크</h2><p>{allOk ? '모두 통과했습니다. 이 파일의 입력은 끝났습니다.' : '빨간 항목을 처리해야 이 파일의 입력이 끝납니다.'}</p></div></div>
      <ul className="checklist">{checks.map(([ok, text, canRetry]) => <li key={text} className={ok ? 'ok' : 'warn'}>
        {ok ? <CheckCircle2 size={17} /> : <CircleAlert size={17} />}{text}
        {canRetry && retryFailed && <button className="btn" onClick={retryFailed}><RotateCw size={15} /> 실패 건 다시 입력</button>}
      </li>)}</ul>
      <p className="checklist-note">실제 납품 검수는 이 체크에 더해, 담당자가 정답을 확인한 거래 표본으로 추천 정확도를 보고, 희망이음에 등록된 날짜·금액·과목을 건별로 맞춰 본 뒤, 담당자분이 실제 업무에 써 보시며 함께 진행합니다.</p>
    </section>
    <section className="panel table-panel reconcile-panel">
      <div className="panel-head"><div><h2>입출금 합계 대조</h2><p>통장과 이번 등록 금액의 차이를 처리 사유별로 확인하세요. 금액 단위는 원입니다.</p></div></div>
      <div className="table-scroll"><table><thead><tr><th>대조 항목</th><th className="number">입금</th><th className="number">출금</th></tr></thead>
        <tbody>{reportRows.map(([label, sums, type]) => <tr className={'reconcile-' + type} key={label}><td>{label}</td>
          <td className="number">{formatMoney(sums.deposit)}</td><td className="number">{formatMoney(sums.withdrawal)}</td></tr>)}</tbody>
      </table></div>
    </section>
    {batch.rejected.length > 0 && <Callout tone="warning">읽을 수 없는 원본 {batch.rejected.length}행은 합계 대조에서 제외했습니다. 원본 파일을 확인해 주세요.</Callout>}
    <section className="panel table-panel">
      <div className="panel-head"><div><h2>건별 처리 결과</h2><p>중복, 미확인 및 실패 사유를 거래별로 확인할 수 있습니다.</p></div></div>
      <div className="table-toolbar">
        <div className="filters">{[['all', '전체', results.length], ['registered', '등록', groups.registered.count],
          ['skipped', '건너뜀', skippedCount], ['failed', '실패', groups.failed.count]].map(([id, label, count]) =>
          <button key={id} onClick={() => setFilter(id)} aria-pressed={filter === id} className={filter === id ? 'selected' : ''}>{label} <span>{count}</span></button>)}</div>
      </div>
      <div className="table-scroll review-scroll"><table>
        <thead><tr><th>거래일</th><th>적요</th><th className="number">입금</th><th className="number">출금</th><th>결과</th><th>상세</th></tr></thead>
        <tbody>{visible.map(({ row, status, message }) => <tr key={row.id}><td className="date-cell">{row.date}</td><td><strong>{row.memo}</strong></td>
          <AmountCells row={row} /><td><Badge status={status} result /></td><td>{message}</td></tr>)}
          {!visible.length && <tr><td className="table-empty" colSpan={6}>해당 결과의 거래가 없습니다.</td></tr>}</tbody>
      </table></div>
      <div className="action-bar"><span>이 계좌에 다시 올린 같은 거래는 중복으로 건너뜁니다.</span>
        <button className="btn" onClick={() => go(1)}><FileUp size={16} /> 새 파일 가져오기</button></div>
    </section>
  </>
}
