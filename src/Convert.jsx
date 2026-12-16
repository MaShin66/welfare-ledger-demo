import { ArrowDown, ArrowRight, CheckCircle2, CircleAlert, FileSpreadsheet } from 'lucide-react'
import { BANKS, formatMoney } from './data'
import { AmountCells, Callout, PageHeading } from './ui'

export default function Convert({ job, go }) {
  const { batch } = job
  const bank = BANKS.find(item => item.id === batch.bankId)
  const raw = batch.raw
  const breaks = batch.balanceBreaks || []
  return <>
    <PageHeading eyebrow="형식 맞추기" title="은행마다 다른 엑셀을 하나의 표로 맞췄습니다" action={
      <button className="btn primary" onClick={() => go(3)}>분류 확인으로 <ArrowRight size={17} /></button>
    }>같은 ‘입금’도 은행마다 <em className="mark">입금액</em>, <em className="mark">+금액</em>, <em className="mark">구분=입금</em>처럼 다르게 적혀 있습니다. 열 제목을 보고 어느 양식인지 알아낸 뒤, 모두 같은 형식으로 바꿉니다. 실제로는 기관에서 평소 내려받는 은행 파일을 기준으로 맞춥니다.</PageHeading>

    <section className="panel mapping-panel">
      <div className="mapping-title static">
        <span className="sample-icon"><FileSpreadsheet size={19} /></span>
        <span className="mapping-name"><strong>{batch.name}</strong>
          <small>{bank.name}(예시 양식)으로 인식 · {bank.detail} · 열 제목이 {batch.headerLine}번째 줄에 있음</small></span>
        <span className="mapping-count">{batch.rows.length}건 변환</span>
      </div>
      <div className="mapping-grid">
        {batch.mapping.map(([standard, rawName]) => <div key={standard}><span>{rawName}</span><ArrowDown size={13} /><strong>{standard}</strong></div>)}
      </div>
    </section>

    <div className="convert-grid">
      <section className="panel">
        <div className="panel-head"><div><h2>원본 엑셀 (앞부분)</h2><p>은행에서 내려받은 그대로입니다.{raw?.skippedTop?.length > 0 && ' 위쪽 안내 문구 ' + raw.skippedTop.length + '줄은 건너뛰었습니다.'}</p></div></div>
        {raw && <div className="table-scroll raw-scroll"><table className="raw-table">
          <thead><tr>{raw.header.map((cell, index) => <th key={index}>{cell}</th>)}</tr></thead>
          <tbody>{raw.rows.map((record, rowIndex) => <tr key={rowIndex}>{raw.header.map((_, index) => <td key={index}>{record[index] ?? ''}</td>)}</tr>)}</tbody>
        </table></div>}
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>바꾼 거래내역 (앞부분)</h2><p>등록된 양식의 은행 파일은 이 모양으로 바뀝니다.</p></div></div>
        <div className="table-scroll raw-scroll"><table>
          <thead><tr><th>거래일</th><th>적요</th><th className="number">입금</th><th className="number">출금</th><th className="number">잔액</th></tr></thead>
          <tbody>{batch.rows.slice(0, 6).map(row => <tr key={row.id}><td className="date-cell">{row.date}</td><td><strong>{row.memo}</strong></td>
            <AmountCells row={row} /><td className="number">{row.balance == null ? '—' : formatMoney(row.balance)}</td></tr>)}</tbody>
        </table></div>
      </section>
    </div>

    {batch.rows.every(row => row.balance == null)
      ? <Callout tone="warning" icon={CircleAlert}>잔액 열이 없어 빠진 거래를 잔액으로 확인할 수 없습니다. 원본 건수와 합계를 따로 확인해 주세요.</Callout>
      : breaks.length === 0
        ? <Callout icon={CheckCircle2}>읽은 거래는 모든 줄에서 ‘앞 잔액 + 입금 − 출금 = 잔액’이 맞습니다.{batch.rejected.length === 0 ? ' 중간에 빠진 거래가 없습니다.' : ''}</Callout>
        : <Callout tone="warning" icon={CircleAlert}>잔액이 이어지지 않는 줄 {breaks.length}개: {breaks.slice(0, 3).join(', ')} — 원본에서 빠진 거래가 있는지 확인해 주세요.</Callout>}
    {batch.rejected.length > 0 && <Callout tone="warning">읽을 수 없는 원본 {batch.rejected.length}행을 제외했습니다. 확인할 행 번호 {batch.rejected.slice(0, 12).join(', ')}{batch.rejected.length > 12 ? ' 외' : ''}</Callout>}
  </>
}
