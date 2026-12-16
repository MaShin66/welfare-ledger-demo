import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, History } from 'lucide-react'
import 'pretendard/dist/web/variable/pretendardvariable.css'
import './style.css'
import { initialState, INSTITUTIONS, STORAGE_KEY, categoryFor } from './data'
import { download, readBankFile, sampleFile } from './files'
import { approve, loadBatch, refreshBatch, retryFailedResults, tick } from './workflow'
import { Callout, Hero, Modal, Sidebar, Stepper, Topbar } from './ui'
import Upload from './Upload'
import Convert from './Convert'
import Review from './Review'
import Rules from './Rules'
import Run from './Run'
import Report from './Report'

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved?.settings && saved?.ledger && saved?.jobs) return saved
  } catch {
    return initialState()
  }
  return initialState()
}

const inProgress = job => ['running', 'approval'].includes(job?.run?.phase)
const sameKeyword = (a, b) => a.normalize('NFKC').toLowerCase().replace(/\s/g, '') === b.normalize('NFKC').toLowerCase().replace(/\s/g, '')

function updateRules(rules, change) {
  const direction = categoryFor(change.categoryId)?.direction
  const existing = rules.find(rule => rule.id === change.id ||
    (sameKeyword(rule.keyword, change.keyword) && categoryFor(rule.categoryId)?.direction === direction))
  const id = existing?.id ?? change.id
  const next = { ...change, id }
  const filtered = rules.filter(rule => rule.id !== id &&
    !(sameKeyword(rule.keyword, change.keyword) && categoryFor(rule.categoryId)?.direction === direction))
  const index = existing ? rules.indexOf(existing) : -1
  if (index < 0) return [next, ...filtered]
  filtered.splice(index, 0, next)
  return filtered
}

function App() {
  const [state, setState] = useState(readState)
  const [page, setPage] = useState('workflow')
  const [busy, setBusy] = useState(false)
  const operation = useRef(0)
  const [error, setError] = useState('')
  const [storageError, setStorageError] = useState(false)
  const [reset, setReset] = useState(false)
  const { institutionId } = state
  const institution = INSTITUTIONS.find(item => item.id === institutionId)
  const account = institution.accounts.find(item => item.id === state.accounts[institutionId])
  const key = institutionId + ':' + account.id
  const job = state.jobs[key]
  const step = job?.step ?? 1
  const settings = state.settings[institutionId]
  const locked = inProgress(job)
  const institutionLocked = Object.entries(state.jobs).some(([jobKey, current]) => jobKey.startsWith(institutionId + ':') && inProgress(current))
  const running = Object.values(state.jobs).some(current => current.run?.phase === 'running')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }, [state])

  useEffect(() => {
    if (!running) return
    const interval = setInterval(() => {
      setState(current => {
        const jobs = { ...current.jobs }, ledger = { ...current.ledger }
        for (const [jobKey, activeJob] of Object.entries(jobs)) {
          if (activeJob.run?.phase !== 'running') continue
          const result = tick(activeJob, ledger[jobKey])
          jobs[jobKey] = result.job
          ledger[jobKey] = result.ledger
        }
        return { ...current, jobs, ledger }
      })
    }, 245)
    return () => clearInterval(interval)
  }, [running])

  function navigate(nextPage) {
    setPage(nextPage)
    window.scrollTo(0, 0)
  }

  function updateJob(update) {
    setState(current => {
      const previous = current.jobs[key]
      const next = update(previous)
      if (!next || next === previous) return current
      return { ...current, jobs: { ...current.jobs, [key]: next } }
    })
  }

  function go(next) {
    updateJob(previous => inProgress(previous)
      ? previous : { ...previous, step: next })
    navigate('workflow')
  }

  function changeContext(update) {
    operation.current++
    setBusy(false)
    setError('')
    setState(update)
    window.scrollTo(0, 0)
  }

  async function handleFile(getFile, { sample = false, save = false } = {}) {
    const token = ++operation.current
    setError('')
    setBusy(true)
    try {
      const file = await getFile()
      if (token !== operation.current) return
      if (save) {
        download(file, file.name)
        return
      }
      const batch = await readBankFile(file)
      if (token !== operation.current) return
      setState(current => ({
        ...current,
        jobs: {
          ...current.jobs,
          [key]: { batch: loadBatch({ ...batch, sample }, current.settings[institutionId], current.ai), step: 2, run: null },
        },
      }))
      navigate('workflow')
    } catch (failure) {
      if (token === operation.current) setError(failure instanceof Error ? failure.message : '파일을 읽는 중 문제가 생겼습니다.')
    } finally {
      if (token === operation.current) setBusy(false)
    }
  }

  function setAI(ai) {
    setState(current => {
      const jobs = { ...current.jobs }
      for (const [jobKey, item] of Object.entries(jobs)) {
        if (!item.batch || item.run) continue
        const id = jobKey.split(':')[0]
        jobs[jobKey] = { ...item, batch: refreshBatch(item.batch, current.settings[id], ai) }
      }
      return { ...current, jobs, ai }
    })
  }

  function changeSetting(editSettings, transaction) {
    setState(current => {
      const currentSettings = current.settings[institutionId]
      const nextSettings = editSettings(currentSettings)
      const jobs = { ...current.jobs }
      for (const [jobKey, item] of Object.entries(jobs)) {
        if (!jobKey.startsWith(institutionId + ':') || !item.batch || inProgress(item)) continue
        const editedBatch = transaction && jobKey === key ? transaction(item.batch) : null
        if (item.run && !editedBatch) continue
        jobs[jobKey] = { ...item, batch: refreshBatch(editedBatch ?? item.batch, nextSettings, current.ai), run: null }
      }
      return { ...current, settings: { ...current.settings, [institutionId]: nextSettings }, jobs }
    })
  }

  function saveClassification(id, value, keyword) {
    const { vendorId, categoryId, project, fund } = value
    const rule = keyword && { id: crypto.randomUUID(), keyword, vendorId, categoryId, project, fund }
    changeSetting(current => rule ? { ...current, rules: updateRules(current.rules, rule) } : current, batch => ({
      ...batch,
      rows: batch.rows.map(row => row.id === id
        ? { ...row, classification: { status: 'manual', vendorId, categoryId, project, fund, reason: keyword ? '담당자 확인 · 규칙 저장' : '담당자가 직접 확인' } }
        : row),
    }))
  }

  function confirmSave() {
    setState(current => {
      const result = approve(current.jobs[key], current.ledger[key])
      return { ...current, jobs: { ...current.jobs, [key]: result.job }, ledger: { ...current.ledger, [key]: result.ledger } }
    })
    window.scrollTo(0, 0)
  }

  function retryFailed() {
    setState(current => {
      const result = retryFailedResults(current.jobs[key], current.ledger[key])
      return { ...current, jobs: { ...current.jobs, [key]: result.job }, ledger: { ...current.ledger, [key]: result.ledger } }
    })
  }

  function showStep(number) {
    if (number === 1 && job?.batch) {
      go(1)
    } else if (number === 5 && job?.run?.phase === 'done') {
      go(5)
    } else if (number > 1 && job?.batch && !locked) {
      go(number)
    }
  }

  return <div className="app-shell">
    <Sidebar page={page} navigate={navigate} onReset={() => setReset(true)} />
    <div className="main-shell">
      <Topbar page={page} institution={institution} account={account}
        setInstitution={id => changeContext(current => ({ ...current, institutionId: id }))}
        setAccount={id => changeContext(current => ({ ...current, accounts: { ...current.accounts, [institutionId]: id } }))} />
      <main className="workspace">
        {storageError && <Callout tone="warning">브라우저 저장 공간을 사용할 수 없습니다. 현재 화면의 작업은 계속할 수 있습니다.</Callout>}
        {page === 'workflow' && <>
          {step === 1 && <Hero />}
          <Stepper step={step} max={job?.run?.phase === 'done' ? 5 : job?.batch ? 4 : 1} go={showStep} locked={locked} />
          {step === 1 && <>
            <Upload busy={busy} error={error} onUpload={file => handleFile(() => file)}
              openSample={bank => handleFile(() => sampleFile(bank, institution, account.id), { sample: true })}
              saveSample={bank => handleFile(() => sampleFile(bank, institution, account.id), { save: true })} />
            {job?.batch && <button className="resume" onClick={() => go(job.run?.phase === 'done' ? 5 : 2)}>
              <History size={17} /><span>{job.batch.name}</span> 현재 작업 이어보기 <ArrowRight size={15} /></button>}
          </>}
          {step === 2 && <Convert key={key} job={job} go={go} />}
          {step === 3 && <Review key={key} job={job} settings={settings} ai={state.ai} setAI={setAI} save={saveClassification} locked={locked} go={go} />}
          {step === 4 && <Run job={job} settings={settings} ledger={state.ledger[key]} method={state.method} manualSave={state.manualSave}
            setOption={(field, value) => setState(current => ({ ...current, [field]: value }))}
            start={() => updateJob(previous => previous.run ? previous : {
              ...previous, run: { phase: 'running', results: [], manualSave: state.manualSave, method: state.method },
            })}
            save={confirmSave} go={go} showReport={() => go(5)} />}
          {step === 5 && <Report key={key} job={job} settings={settings} go={go} retryFailed={retryFailed} />}
        </>}
        {page === 'rules' && <Rules key={institutionId} institution={institution} settings={settings} locked={institutionLocked}
          saveRule={rule => {
            const change = { ...rule, id: rule.id || crypto.randomUUID() }
            changeSetting(current => ({ ...current, rules: updateRules(current.rules, change) }))
          }}
          saveVendor={vendor => {
            const change = { ...vendor, id: vendor.id || crypto.randomUUID() }
            changeSetting(current => ({
              ...current, vendors: vendor.id
                ? current.vendors.map(item => item.id === vendor.id ? change : item) : [...current.vendors, change],
            }))
          }} />}
        {page === 'report' && <Report key={key} job={job} settings={settings} go={go} retryFailed={retryFailed} showWorkflow={() => navigate('workflow')} />}
        <footer className="footer"><span>결록 · 복지기관 회계 업무</span><span>제안용 데모 · 실제 희망이음과 연결되지 않습니다</span></footer>
      </main>
    </div>
    {reset && <Modal title="데모를 초기화할까요?" onClose={() => setReset(false)}>
      <p className="dialog-copy">이 브라우저에 저장된 거래내역, 수정한 규칙과 등록 결과를 지우고 처음 예시 상태로 돌아갑니다.</p>
      <div className="dialog-actions"><button className="btn" onClick={() => setReset(false)}>취소</button>
        <button className="btn primary" onClick={() => {
          changeContext(initialState)
          setReset(false)
          navigate('workflow')
        }}>데모 초기화</button></div>
    </Modal>}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
