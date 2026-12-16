import { useState } from 'react'
import { ArrowDown, ArrowRight, ChevronDown, FileSpreadsheet, Pencil, Search, Sparkles } from 'lucide-react'
import { BANKS, CATEGORIES, FUNDS, PROJECTS, categoryFor, formatMoney, isConfirmed, summarize } from './data'
import { AmountCells, Badge, Callout, Modal, PageHeading } from './ui'

export function ClassificationFields({ value, setValue, vendors, direction }) {
  const change = event => setValue({ ...value, [event.target.name]: event.target.value })
  return <div className="form-grid">
    <label>거래처<select name="vendorId" value={value.vendorId} onChange={change} required>
      <option value="">거래처 선택</option>{vendors.map(vendor => <option value={vendor.id} key={vendor.id}>{vendor.name}</option>)}
    </select></label>
    <label>예산과목 (관 / 항 / 목)<select name="categoryId" value={value.categoryId} onChange={change} required>
      <option value="">예산과목 선택</option>
      {['in', 'out'].filter(type => !direction || direction === type).map(type => <optgroup label={type === 'in' ? '세입' : '세출'} key={type}>
        {CATEGORIES.filter(category => category.direction === type).map(category => <option key={category.id} value={category.id}>
          {category.group} / {category.section} / {category.item}
        </option>)}
      </optgroup>)}
    </select></label>
    <label>사업<select name="project" value={value.project} onChange={change} required>
      <option value="">사업 선택</option>{PROJECTS.map(project => <option key={project}>{project}</option>)}
    </select></label>
    <label>재원<select name="fund" value={value.fund} onChange={change} required>
      <option value="">재원 선택</option>{FUNDS.map(fund => <option key={fund}>{fund}</option>)}
    </select></label>
  </div>
}

function EditTransaction({ row, settings, save, close }) {
  const [value, setValue] = useState(row.classification)
  const [remember, setRemember] = useState(false)
  const [keyword, setKeyword] = useState(row.memo)
  return <Modal title="거래 분류 확인" onClose={close}>
    <div className="transaction-detail"><strong>{row.memo}</strong><span>{row.date} · {row.deposit ? '입금' : '출금'} {formatMoney(row.deposit || row.withdrawal)}원</span></div>
    <form onSubmit={event => {
      event.preventDefault()
      if (remember && !keyword.trim()) return
      save(row.id, value, remember ? keyword.trim() : null)
      close()
    }}>
      <ClassificationFields value={value} setValue={setValue} direction={row.deposit ? 'in' : 'out'} vendors={settings.vendors} />
      <div className="remember">
        <label className="check-label"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />
          앞으로도 이렇게 자동 분류 (규칙으로 저장)</label>
        {remember && <label className="keyword-field">적요에 포함된 키워드
          <input required value={keyword} pattern=".*\S.*" onChange={event => setKeyword(event.target.value)} /></label>}
      </div>
      <div className="dialog-actions"><button type="button" className="btn" onClick={close}>취소</button><button className="btn primary">확인 및 저장</button></div>
    </form>
  </Modal>
}

export default function Review({ job, settings, ai, setAI, save, go, locked }) {
  const { batch } = job
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [editId, setEditId] = useState(null)
  const unconfirmed = batch.rows.filter(row => !isConfirmed(row.classification)).length
  const filtered = batch.rows.filter(row => {
    if (filter === 'pending' && isConfirmed(row.classification)) return false
    if (filter === 'confirmed' && !isConfirmed(row.classification)) return false
    return !query.trim() || (row.memo + ' ' + row.vendorCandidate + ' ' + (settings.vendors.find(vendor => vendor.id === row.classification.vendorId)?.name || '')).toLowerCase().includes(query.trim().toLowerCase())
  })
  const sums = summarize(batch.rows)
  const editRow = batch.rows.find(row => row.id === editId)
  return <>
    <PageHeading eyebrow="분류 확인" title="예산과목을 확인하세요" action={
      <button className="btn primary" onClick={() => go(4)}>자동 입력으로 <ArrowRight size={17} /></button>
    }>‘확인 필요’에서 거래처와 관·항·목을 검토하세요.{unconfirmed > 0 && ' 미확인 ' + unconfirmed + '건은 입력 시 건너뜁니다.'}</PageHeading>
    <section className="panel table-panel">
      <div className="panel-head table-head">
        <div><h2>거래별 분류 결과 <span className="count-label">{batch.rows.length}건</span></h2>
          <p>입금 {formatMoney(sums.deposit)}원 <span className="middot">·</span> 출금 {formatMoney(sums.withdrawal)}원 <span className="middot">·</span> 예산과목은 사회복지시설 회계 예시입니다.</p></div>
        <label className="switch-label" title="예시 거래의 모의 AI 제안"><Sparkles size={15} /> AI 제안 (모의)
          <input className="switch" type="checkbox" checked={ai} disabled={locked} onChange={event => setAI(event.target.checked)} />
        </label>
      </div>
      <div className="table-toolbar">
        <div className="filters" aria-label="분류 상태 필터">
          {[['all', '전체', batch.rows.length], ['pending', '확인 필요', unconfirmed], ['confirmed', '확정', batch.rows.length - unconfirmed]].map(([id, label, count]) =>
            <button key={id} className={filter === id ? 'selected' : ''} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label} <span>{count}</span></button>)}
        </div>
        <label className="search"><Search size={16} /><input placeholder="적요·거래처 검색" value={query} onChange={event => setQuery(event.target.value)} aria-label="적요·거래처 검색" /></label>
      </div>
      <div className="table-scroll review-scroll">
        <table><thead><tr><th scope="col">거래일</th><th scope="col">적요 / 거래처</th><th scope="col" className="number">입금</th><th scope="col" className="number">출금</th><th scope="col" className="number">잔액</th><th scope="col">예산과목 · 사업/재원</th><th scope="col">분류 상태 / 근거</th><th scope="col"><span className="sr-only">수정</span></th></tr></thead>
          <tbody>{filtered.map(row => {
            const category = categoryFor(row.classification.categoryId)
            const vendor = settings.vendors.find(item => item.id === row.classification.vendorId)
            return <tr key={row.id}><td className="date-cell">{row.date}</td><td><strong>{row.memo}</strong><small>{vendor ? vendor.name : '후보 · ' + row.vendorCandidate}</small></td>
              <AmountCells row={row} /><td className="number">{row.balance == null ? '—' : formatMoney(row.balance)}</td>
              <td>{category ? <><strong>{category.item}</strong><small>{category.group} / {category.section}<br />{row.classification.project} · {row.classification.fund}</small></> : '—'}</td>
              <td><Badge status={row.classification.status} /><small>{row.classification.reason}</small></td>
              <td><button disabled={locked} className="icon-button" title="분류 확인" aria-label={row.memo + ' 분류 확인'} onClick={() => setEditId(row.id)}><Pencil size={15} /></button></td>
            </tr>
          })}
          {!filtered.length && <tr><td colSpan={8} className="table-empty">조건에 맞는 거래가 없습니다.</td></tr>}</tbody>
        </table>
      </div>
    </section>
    {editRow && <EditTransaction row={editRow} settings={settings} save={save} close={() => setEditId(null)} />}
  </>
}
