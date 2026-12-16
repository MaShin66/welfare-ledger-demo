import { useState } from 'react'
import { Building2, Pencil, Plus, SlidersHorizontal } from 'lucide-react'
import { categoryFor } from './data'
import { ClassificationFields } from './Review'
import { Callout, Modal, PageHeading } from './ui'

function RuleEditor({ initial, settings, onClose, save }) {
  const [value, setValue] = useState(initial ?? { keyword: '', vendorId: '', categoryId: '', project: '', fund: '' })
  return <Modal title={initial ? '분류 규칙 수정' : '분류 규칙 추가'} onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); if (value.keyword.trim()) { save({ ...value, keyword: value.keyword.trim() }); onClose() } }}>
      <label className="keyword-field">적요 키워드<input autoFocus required pattern=".*\S.*" value={value.keyword}
        onChange={event => setValue({ ...value, keyword: event.target.value })} placeholder="예: 급식" /></label>
      <ClassificationFields value={value} setValue={setValue} vendors={settings.vendors} />
      <div className="dialog-actions"><button type="button" className="btn" onClick={onClose}>취소</button><button className="btn primary">규칙 저장</button></div>
    </form>
  </Modal>
}

function VendorEditor({ initial, onClose, save }) {
  const [value, setValue] = useState(initial ?? { name: '', note: '' })
  return <Modal title={initial ? '거래처 수정' : '거래처 추가'} onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); if (value.name.trim()) { save({ ...value, name: value.name.trim() }); onClose() } }}>
      <label className="keyword-field">거래처 이름<input autoFocus required pattern=".*\S.*" value={value.name} onChange={event => setValue({ ...value, name: event.target.value })} /></label>
      <label className="keyword-field">메모<input value={value.note} onChange={event => setValue({ ...value, note: event.target.value })} /></label>
      <div className="dialog-actions"><button type="button" className="btn" onClick={onClose}>취소</button><button className="btn primary">거래처 저장</button></div>
    </form>
  </Modal>
}

export default function Rules({ institution, settings, saveRule, saveVendor, locked }) {
  const [tab, setTab] = useState('rules')
  const [dialog, setDialog] = useState(null)
  const rules = tab === 'rules'
  return <>
    <PageHeading eyebrow="기관별 설정" title="거래처와 분류 규칙" action={<span className="institution-tag"><Building2 size={17} />{institution.name}</span>}>
      자주 나오는 적요를 거래처와 예산과목에 연결해 두면 다음 거래부터 자동 적용됩니다.
    </PageHeading>
    <section className="panel table-panel">
      <div className="panel-head table-head">
        <div className="filters"><button className={rules ? 'selected' : ''} onClick={() => setTab('rules')}>키워드 규칙 <span>{settings.rules.length}</span></button>
          <button className={rules ? '' : 'selected'} onClick={() => setTab('vendors')}>거래처 <span>{settings.vendors.length}</span></button></div>
        <button className="btn primary" disabled={locked} onClick={() => setDialog({ tab })}><Plus size={16} />{rules ? '규칙 추가' : '거래처 추가'}</button>
      </div>
      {locked && <Callout>자동 입력이 끝나면 현재 기관의 설정을 수정할 수 있습니다.</Callout>}
      <div className="table-scroll"><table>
        <thead>{rules ? <tr><th>적요 키워드</th><th>거래처</th><th>예산과목 (예시)</th><th>사업</th><th>재원</th><th><span className="sr-only">수정</span></th></tr>
          : <tr><th>거래처 이름</th><th>메모</th><th className="number">연결된 규칙</th><th><span className="sr-only">수정</span></th></tr>}</thead>
        <tbody>{rules ? settings.rules.map(rule => {
          const category = categoryFor(rule.categoryId)
          return <tr key={rule.id}><td><span className="keyword-chip">{rule.keyword}</span></td><td>{settings.vendors.find(vendor => vendor.id === rule.vendorId)?.name}</td>
            <td><strong>{category.item}</strong><small>{category.group} / {category.section}</small></td><td>{rule.project}</td><td>{rule.fund}</td>
            <td><button disabled={locked} className="icon-button" aria-label={rule.keyword + ' 규칙 수정'} title="규칙 수정" onClick={() => setDialog({ tab, initial: rule })}><Pencil size={15} /></button></td></tr>
        }) : settings.vendors.map(vendor => <tr key={vendor.id}><td><strong>{vendor.name}</strong></td><td>{vendor.note || '—'}</td>
          <td className="number">{settings.rules.filter(rule => rule.vendorId === vendor.id).length}개</td>
          <td><button disabled={locked} className="icon-button" aria-label={vendor.name + ' 거래처 수정'} title="거래처 수정" onClick={() => setDialog({ tab, initial: vendor })}><Pencil size={15} /></button></td></tr>)}</tbody>
      </table></div>
      {rules && <div className="panel-foot rules-foot"><SlidersHorizontal size={15} /> 여러 키워드가 일치하면 더 구체적인 긴 키워드를 먼저 적용합니다.</div>}
    </section>
    {dialog?.tab === 'rules' && <RuleEditor initial={dialog.initial} settings={settings} onClose={() => setDialog(null)} save={saveRule} />}
    {dialog?.tab === 'vendors' && <VendorEditor initial={dialog.initial} onClose={() => setDialog(null)} save={saveVendor} />}
  </>
}
