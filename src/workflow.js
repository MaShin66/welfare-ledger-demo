import { classify, isConfirmed, ledgerEntry, matchesEntry, summarize } from './data'

export function loadBatch(batch, settings, useAI) {
  return { ...batch, rows: batch.rows.map(row => ({ ...row, classification: classify(row, settings, useAI) })) }
}

export function refreshBatch(batch, settings, useAI) {
  return {
    ...batch,
    rows: batch.rows.map(row => row.classification.status === 'manual' ? row :
      { ...row, classification: classify(row, settings, useAI) }),
  }
}

export function tick(job, ledger) {
  const { run, batch } = job
  const index = run.results.length
  if (run.phase !== 'running' || index >= batch.rows.length) return { job, ledger }

  if (run.retryWait > 0) return { job: { ...job, run: { ...run, retryWait: run.retryWait - 1 } }, ledger }
  const row = batch.rows[index]
  const duplicate = ledger.some(entry => matchesEntry(entry, row)) ||
    run.results.some((result, rowIndex) => result.status === 'ready' && matchesEntry(ledgerEntry(batch.rows[rowIndex]), row))
  const slow = batch.sample && run.method === 'screen' && /급여 복지팀/.test(row.memo)
  if (slow && !duplicate && isConfirmed(row.classification) && !(run.retried || []).includes(row.id)) {
    // 화면 응답이 늦은 상황: 이번 차례는 입력을 지우고 다음 차례에 처음부터 다시 넣는다
    return { job: { ...job, run: { ...run, retried: [...(run.retried || []), row.id], retrying: row.id, retryWait: 6 } }, ledger }
  }
  const again = (run.retried || []).includes(row.id) ? ' (저장 버튼을 누르기 전 화면 응답이 늦어 다시 입력, 2번째 시도)' : ''
  let result
  if (duplicate) result = { status: 'duplicate', message: '같은 거래가 이미 등록됐거나 입력 대기 중입니다.' }
  else if (!isConfirmed(row.classification)) result = { status: 'unreviewed', message: '분류를 확인한 뒤 다시 입력할 수 있습니다.' }
  else if (batch.sample && row.memo === '공방 온실자재') result = { status: 'failed', message: '모의 응답 오류 · 항목 확인 후 재시도 대상' }
  else if (run.manualSave) result = { status: 'ready', message: '입력 완료 · 담당자 저장 대기' + again, retried: !!again }
  else result = { status: 'registered', message: '가상 장부에 등록했습니다.' + again, retried: !!again }

  const results = [...run.results, result]
  const complete = results.length === batch.rows.length
  const phase = complete ? (results.some(item => item.status === 'ready') ? 'approval' : 'done') : 'running'
  return {
    ledger: result.status === 'registered' ? [...ledger, ledgerEntry(row)] : ledger,
    job: { ...job, run: { ...run, results, phase, retrying: null }, step: phase === 'done' ? 5 : 4 },
  }
}

export function approve(job, ledger) {
  if (job.run.phase !== 'approval') return { job, ledger }
  const entries = [...ledger]
  const results = job.run.results.map((result, index) => {
    if (result.status !== 'ready') return result
    const row = job.batch.rows[index]
    if (entries.some(entry => matchesEntry(entry, row))) {
      return { status: 'duplicate', message: '저장 직전 대조에서 같은 거래를 발견했습니다.' }
    }
    entries.push(ledgerEntry(row))
    return { ...result, status: 'registered', message: '담당자 확인 후 가상 장부에 등록했습니다.' + (result.retried ? ' (2번째 시도)' : '') + (result.recovered ? ' (실패 건 재입력)' : '') }
  })
  return { ledger: entries, job: { ...job, step: 5, run: { ...job.run, phase: 'done', results } } }
}

export function resultGroups(job) {
  const groups = { registered: [], duplicate: [], unreviewed: [], failed: [], ready: [] }
  job.run.results.forEach((result, index) => groups[result.status].push(job.batch.rows[index]))
  return Object.fromEntries(Object.entries(groups).map(([key, rows]) => [key, { count: rows.length, ...summarize(rows) }]))
}

export function retryFailedResults(job, ledger) {
  if (job?.run?.phase !== 'done') return { job, ledger }
  const entries = [...ledger]
  const results = job.run.results.map((result, index) => {
    if (result.status !== 'failed') return result
    const row = job.batch.rows[index]
    if (entries.some(entry => matchesEntry(entry, row))) return { status: 'duplicate', message: '다시 입력 전 대조에서 같은 거래를 발견했습니다.' }
    if (job.run.manualSave) return { status: 'ready', message: '실패 건 다시 입력 · 담당자 저장 대기', recovered: true }
    entries.push(ledgerEntry(row))
    return { status: 'registered', message: '실패 건을 다시 입력해 저장했습니다.', recovered: true }
  })
  const waiting = results.some(result => result.status === 'ready')
  return { ledger: entries, job: { ...job, step: waiting ? 4 : job.step, run: { ...job.run, results, phase: waiting ? 'approval' : 'done' } } }
}
