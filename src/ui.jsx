import { useEffect, useRef } from 'react'
import {
  ArrowLeftRight, Building2, Check, ChevronDown, ChevronRight,
  ClipboardCheck, FileSpreadsheet, Files, Info, Landmark, ListChecks, RotateCcw, Settings2, Shuffle, X,
} from 'lucide-react'
import { formatMoney, INSTITUTIONS, PERIOD } from './data'

export const STEPS = [
  { name: '거래내역 가져오기', description: '은행 파일 선택', icon: FileSpreadsheet },
  { name: '형식 맞추기', description: '은행 양식 → 표준 표', icon: Shuffle },
  { name: '분류 확인', description: '거래처 · 예산과목', icon: ListChecks },
  { name: '자동 입력', description: '희망이음 입력 시연', icon: ArrowLeftRight },
  { name: '결과 검수', description: '통장 합계 대조', icon: ClipboardCheck },
]

export function Logo() {
  return <div className="brand">
    <div className="brand-mark"><Files size={22} strokeWidth={2.1} /></div>
    <div><div className="brand-name">결록<span>.</span></div><div className="brand-caption">복지기관 회계 업무</div></div>
  </div>
}

const NAV_ITEMS = [
  { id: 'workflow', label: '거래내역 처리', icon: ArrowLeftRight },
  { id: 'rules', label: '거래처·분류 규칙', icon: Settings2 },
  { id: 'report', label: '검수 리포트', icon: ClipboardCheck },
]

export function Sidebar({ page, navigate, onReset }) {
  return <aside className="sidebar">
    <Logo />
    <nav className="nav" aria-label="업무 메뉴">
      <div className="nav-caption">회계 업무</div>
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
        <button key={id} className={'nav-link ' + (page === id ? 'active' : '')}
          aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>
          <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
          {page === id && <ChevronRight size={15} className="nav-arrow" />}
        </button>
      ))}
    </nav>
    <div className="sidebar-bottom">
      <div className="demo-note"><span className="demo-dot" /><div><strong>제안용 데모</strong><p>실제 희망이음과<br />연결되지 않습니다</p></div></div>
      <button className="reset-button" onClick={onReset}><RotateCcw size={15} /> 데모 초기화</button>
    </div>
  </aside>
}

export function Topbar({ page, institution, account, setInstitution, setAccount }) {
  return <header className="topbar">
    <div className="breadcrumb"><span>회계 업무</span><ChevronRight size={13} /><strong>{NAV_ITEMS.find(item => item.id === page).label}</strong></div>
    <div className="context-picker">
      <label className="context-select institution-select">
        <span className="context-icon"><Building2 size={17} /></span>
        <span className="context-text"><small>현재 기관</small><strong>{institution.name}</strong></span>
        <ChevronDown size={15} className="context-chevron" />
        <select aria-label="현재 기관" value={institution.id} onChange={event => setInstitution(event.target.value)}>
          {INSTITUTIONS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="context-select">
        <span className="context-text"><small>현재 계좌</small><strong>{account.name} · 끝자리 {account.last}</strong></span>
        <ChevronDown size={15} className="context-chevron" />
        <select aria-label="현재 계좌" value={account.id} onChange={event => setAccount(event.target.value)}>
          {institution.accounts.map(item => <option key={item.id} value={item.id}>{item.name} · 끝자리 {item.last}</option>)}
        </select>
      </label>
    </div>
  </header>
}

export function Stepper({ step, max, go, locked }) {
  return <nav className="stepper" aria-label="처리 단계">
    {STEPS.map(({ name, description, icon: Icon }, index) => {
      const number = index + 1
      const active = step === number
      const complete = step > number
      return <button key={name} onClick={() => go(number)} disabled={number > max || locked}
        className={'step ' + (active ? 'active' : '') + (complete ? ' complete' : '')} aria-current={active ? 'step' : undefined}>
        <span className="step-icon">{complete ? <Check size={18} /> : <Icon size={18} />}</span>
        <span><strong>{name}</strong><small>{description}</small></span>
        {number < STEPS.length && <ChevronRight className="step-arrow" size={15} />}
      </button>
    })}
  </nav>
}

export function Hero() {
  return <section className="hero">
    <div className="hero-copy">
      <div className="hero-kicker"><span /> 은행 거래내역 자동입력</div>
      <h1>통장 거래를<br />회계 장부로 옮기세요</h1>
      <p>은행 파일을 올리면 예산과목을 분류하고, 희망이음에 입력할 내용을 준비합니다.</p>
    </div>
    <div className="hero-art" aria-hidden="true">
      <div className="orbit orbit-outer" /><div className="orbit orbit-inner" />
      <div className="orbit-star star-one">+</div><div className="orbit-star star-two">+</div>
      <div className="graphic-file">
        <div className="graphic-card-head"><Landmark size={19} /><span>은행 거래내역</span></div>
        <div className="graphic-line"><i /><i /></div><div className="graphic-line"><i /><i /></div><div className="graphic-line"><i /><i /></div>
      </div>
      <div className="graphic-path" /><div className="graphic-arrow"><ChevronRight size={19} /></div>
      <div className="graphic-book">
        <div className="graphic-card-head"><ClipboardCheck size={19} /><span>회계 장부</span></div>
        <div className="graphic-result"><Check size={12} /><i /></div><div className="graphic-result"><Check size={12} /><i /></div>
        <span className="graphic-stamp"><Check size={21} strokeWidth={2.5} /></span>
      </div>
    </div>
  </section>
}

export function PageHeading({ eyebrow, title, children, action }) {
  return <div className="page-heading">
    <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{children && <p>{children}</p>}</div>
    {action}
  </div>
}

export function PeriodLabel() {
  return <span className="period-label">{PERIOD} 예시</span>
}

export function Callout({ children, tone = '', icon: Icon = Info }) {
  return <div className={'callout ' + tone}><Icon size={17} /><div>{children}</div></div>
}

export function AmountCells({ row }) {
  return <>
    <td className="number amount-in">{row.deposit ? formatMoney(row.deposit) : <span className="dash">—</span>}</td>
    <td className="number amount-out">{row.withdrawal ? formatMoney(row.withdrawal) : <span className="dash">—</span>}</td>
  </>
}

const CLASS_LABELS = {
  rule: ['규칙으로 확정', 'success'], manual: ['담당자 확인', 'success'],
  suggested: ['AI 제안 · 확인 필요', 'warning'], unclassified: ['분류 못 함 · 직접 선택', 'neutral'],
}
export const RESULT_LABELS = {
  ready: ['저장 대기', 'info'], registered: ['등록', 'success'],
  duplicate: ['중복 건너뜀', 'neutral'], unreviewed: ['미확인 건너뜀', 'warning'], failed: ['실패', 'danger'],
}

export function Badge({ status, result = false }) {
  const [label, tone] = (result ? RESULT_LABELS : CLASS_LABELS)[status] ?? ['입력 대기', 'neutral']
  return <span className={'badge ' + tone}><i />{label}</span>
}

export function Modal({ title, children, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => { if (dialog.open) dialog.close() }
  }, [])
  return <dialog ref={ref} className="dialog" onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="dialog-header"><h2>{title}</h2><button type="button" className="icon-button" title="닫기" aria-label="닫기" onClick={onClose}><X size={20} /></button></div>
    {children}
  </dialog>
}
