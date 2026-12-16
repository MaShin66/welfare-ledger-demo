import { useRef, useState } from 'react'
import { ArrowDownToLine, ArrowUpRight, ChevronRight, FileSpreadsheet, FileUp, ShieldCheck } from 'lucide-react'
import { BANKS } from './data'
import { Callout, PeriodLabel } from './ui'

export default function Upload({ onUpload, openSample, saveSample, busy, error }) {
  const input = useRef(null)
  const [dragging, setDragging] = useState(false)
  return <>
    <div className="upload-grid">
      <section className="panel upload-panel">
        <div className="panel-head">
          <div><h2>거래 파일 업로드</h2><p>은행에서 내려받은 거래내역 파일을 올려 주세요.</p></div>
        </div>
        <div className={'dropzone ' + (dragging ? 'dragging' : '')}
          onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true) }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
          onDrop={event => {
            event.preventDefault()
            setDragging(false)
            if (!busy && event.dataTransfer.files[0]) onUpload(event.dataTransfer.files[0])
          }}>
          <span className="upload-icon"><FileUp size={26} strokeWidth={1.8} /></span>
          <strong>{busy ? '파일을 읽고 있습니다' : '여기에 파일을 끌어다 놓으세요'}</strong>
          <small>엑셀(.xlsx), CSV(.csv) 지원</small>
          <button className="btn primary" disabled={busy} onClick={() => input.current.click()}><FileSpreadsheet size={17} /> 파일 선택</button>
          <input ref={input} hidden type="file" aria-label="은행 거래내역 파일" accept=".xlsx,.csv" onChange={event => {
            if (event.target.files[0]) onUpload(event.target.files[0])
            event.target.value = ''
          }} />
        </div>
        <div className="panel-foot"><ShieldCheck size={16} /> 파일은 이 브라우저 안에서만 처리되고, 초기화 전까지 이 브라우저에 남습니다. 예시 파일이나 개인정보를 가린 파일로 체험해 주세요.</div>
        {error && <Callout tone="error"><span role="alert">{error}</span></Callout>}
      </section>
      <section className="panel sample-panel">
        <div className="panel-head sample-head"><div><h2>예시로 체험하기</h2><p>파일 없이 바로 시작할 수 있어요.</p></div><ArrowUpRight size={17} /></div>
        <div className="samples">
          {BANKS.map((bank, index) => <div className="sample-row" key={bank.id}>
            <button className="sample-open" onClick={() => openSample(bank)} disabled={busy}>
              <span className={'sample-icon bank-' + index}><FileSpreadsheet size={19} /></span>
              <span><strong>{bank.name}</strong><small>{bank.type}</small></span>
              <ChevronRight size={15} className="sample-arrow" />
            </button>
            <button className="icon-button sample-download" disabled={busy} title={bank.name + ' 예시 파일 다운로드'}
              aria-label={bank.name + ' 예시 파일 다운로드'} onClick={() => saveSample(bank)}><ArrowDownToLine size={16} /></button>
          </div>)}
        </div>
        <p className="sample-scope">가상 양식 3종으로 체험합니다. 실제 견적은 기관에서 쓰는 은행 양식 2종 기준입니다.</p>
        <div className="sample-footer"><PeriodLabel /><span>가상 기관 거래내역</span></div>
      </section>
    </div>
  </>
}
