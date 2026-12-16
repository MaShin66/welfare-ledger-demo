import Papa from 'papaparse'
import { BANKS, categoryFor, sampleTransactions } from './data'

const fields = {
  date: ['거래일', '거래일자', '거래일시', '거래일시간', '거래일시각', '일자', '입출금일', '처리일', 'date', 'transactiondate'],
  memo: ['적요', '거래적요', '적요내용', '내역', '기재내용', '내용', '거래내용', '거래내역', '거래기록', '메모', 'description', 'memo'],
  deposit: ['입금', '입금액', '입금금액', '맡기신금액', '수입', '입금원', 'deposit', 'credit'],
  withdrawal: ['출금', '출금액', '출금금액', '찾으신금액', '지출', '출금원', 'withdrawal', 'debit'],
  amount: ['금액', '거래금액', '거래액', '입출금액', '금액원', '거래금액원', 'amount'],
  balance: ['잔액', '거래후잔액', '거래잔액', '통장잔액', '남은금액', '잔액원', 'balance'],
  time: ['거래시간', '시간', '시각', '거래시각'],
  kind: ['구분', '입출금구분', '거래구분', '입지구분'],
  vendor: ['거래처', '거래처후보', '상대처', '거래상대', '보낸분받는분', '거래상대명', '상대명', 'vendor', 'counterparty'],
}

const cleanHeader = value => String(value ?? '').normalize('NFKC').toLowerCase().replace(/\(\s*원\s*\)/g, '').replace(/[\s_.()\-]/g, '')
const dateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' })

function readDate(value) {
  if (value instanceof Date) return dateFormatter.format(value)
  if (typeof value === 'number' && value >= 20000 && value <= 80000) {
    return dateFormatter.format(new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000))
  }
  const match = String(value ?? '').trim().match(/^(\d{4})[.\-/년\s]?(\d{1,2})[.\-/월\s]?(\d{1,2})(?=$|[일.\sT])/)
  if (!match) return null
  const [, year, rawMonth, rawDay] = match
  const date = year + '-' + rawMonth.padStart(2, '0') + '-' + rawDay.padStart(2, '0')
  const parsed = new Date(date + 'T00:00:00Z')
  return Number.isFinite(parsed.getTime()) && dateFormatter.format(parsed) === date ? date : null
}

function readAmount(value) {
  if (value == null || value === '' || /^[-–—]$/.test(String(value).trim())) return 0
  const normalized = String(value).trim().replace(/[,\s₩원]/g, '').replace(/[−–]/g, '-').replace(/^\((.+)\)$/, '-$1')
  if (!/^[+-]?\d+(\.0+)?$/.test(normalized)) return NaN
  return Number(normalized)
}

const isBlank = value => value == null || String(value).trim() === ''

function detectColumns(row) {
  const headers = row.map(cleanHeader)
  return Object.fromEntries(Object.entries(fields).map(([field, aliases]) => [field, headers.findIndex(header => aliases.includes(header))]))
}

export function parseTable(table, name) {
  let columns, headerIndex = -1
  for (const [index, row] of table.slice(0, 40).entries()) {
    const candidate = detectColumns(row)
    const hasSplitColumns = candidate.deposit >= 0 && candidate.withdrawal >= 0
    if (candidate.date >= 0 && candidate.memo >= 0 && (hasSplitColumns || candidate.amount >= 0)) {
      headerIndex = index
      columns = candidate
      break
    }
  }
  if (headerIndex < 0) throw new Error('거래일·적요·금액 열을 찾지 못했습니다. 열 제목과 예시 파일을 확인해 주세요.')
  const split = columns.deposit >= 0 && columns.withdrawal >= 0
  const kinded = !split && columns.kind >= 0
  const header = table[headerIndex]
  const label = field => columns[field] >= 0 ? String(header[columns[field]]) : '원본 열 없음'
  const mapping = [
    ['거래일', label('date')],
    ['적요', label('memo')],
    ['입금', split ? label('deposit') : kinded ? label('amount') + ' (' + label('kind') + '=입금)' : label('amount') + ' (+)'],
    ['출금', split ? label('withdrawal') : kinded ? label('amount') + ' (' + label('kind') + '=출금)' : label('amount') + ' (−)'],
    ['잔액', label('balance')],
    ['거래처 후보', columns.vendor >= 0 ? label('vendor') : label('memo') + '에서 추출'],
  ]
  const rows = [], rejected = []
  const inputRows = table.slice(headerIndex + 1)
  inputRows.forEach((record, index) => {
    if (record.every(isBlank)) return
    const line = headerIndex + index + 2
    const cell = field => record[columns[field]]
    const date = readDate(cell('date'))
    const memo = String(cell('memo') ?? '').trim()
    const balance = isBlank(cell('balance')) ? null : readAmount(cell('balance'))
    const rawAmount = split ? 0 : readAmount(cell('amount'))
    const kindText = kinded ? String(cell('kind') ?? '').replace(/\s/g, '') : ''
    const kindSign = !kinded ? 0 : ['입금', '입'].includes(kindText) ? 1 : ['출금', '출', '지급'].includes(kindText) ? -1 : NaN
    const signed = kinded ? kindSign * Math.abs(rawAmount) : rawAmount
    const deposit = split ? readAmount(cell('deposit')) : Math.max(signed, 0)
    const withdrawal = split ? Math.abs(readAmount(cell('withdrawal'))) : Math.max(-signed, 0)
    if (!date || !memo || !Number.isSafeInteger(deposit) || !Number.isSafeInteger(withdrawal) ||
      deposit < 0 || (deposit === 0) === (withdrawal === 0) || (balance != null && !Number.isSafeInteger(balance))) {
      rejected.push(line)
      return
    }
    const timeSource = columns.time >= 0 ? cell('time') : cell('date')
    const time = String(timeSource ?? '').match(/(\d{1,2}):(\d{2})/)
    rows.push({
      id: 'row-' + line, date, memo, deposit, withdrawal, balance,
      time: time ? time[1].padStart(2, '0') + ':' + time[2] : null,
      vendorCandidate: String(cell('vendor') ?? memo).trim() || memo,
    })
  })
  if (!rows.length) throw new Error('읽을 수 있는 거래가 없습니다. 날짜, 적요, 입출금 금액을 확인해 주세요.')
  const bank = split ? BANKS[0] : kinded ? BANKS[2] : BANKS[1]
  // 잔액 검산: 앞 줄 잔액 + 입금 − 출금 = 이 줄 잔액
  const balanceBreaks = rows.filter((row, index) => index > 0 && row.balance != null && rows[index - 1].balance != null &&
    rows[index - 1].balance + row.deposit - row.withdrawal !== row.balance).map(row => row.date + ' ' + row.memo)
  const cellText = value => value instanceof Date ? dateFormatter.format(value) : value == null ? '' : String(value)
  const raw = {
    skippedTop: table.slice(0, headerIndex).map(row => row.filter(cell => !isBlank(cell)).map(cellText).join(' ')).filter(Boolean),
    header: header.map(cellText),
    rows: inputRows.filter(record => !record.every(isBlank)).slice(0, 6).map(record => record.map(cellText)),
  }
  return { name, bankId: bank.id, mapping, rows, rejected, headerLine: headerIndex + 1, balanceBreaks, raw }
}

export async function readBankFile(file) {
  const extension = file.name.split('.').pop().toLowerCase()
  if (extension === 'xlsx') {
    const { default: readExcel } = await import('read-excel-file')
    const table = await readExcel(file).catch(() => {
      throw new Error('엑셀 파일을 열 수 없습니다. 암호가 없는 .xlsx 파일인지 확인해 주세요.')
    })
    return parseTable(table, file.name)
  }
  if (extension === 'csv') {
    const buffer = await file.arrayBuffer()
    let csv
    try {
      csv = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
    } catch {
      csv = new TextDecoder('euc-kr').decode(buffer)
    }
    const parsed = Papa.parse(csv, { skipEmptyLines: false })
    if (parsed.errors.some(error => error.type === 'Quotes')) throw new Error('CSV의 따옴표가 닫히지 않았습니다. 파일을 확인해 주세요.')
    return parseTable(parsed.data, file.name)
  }
  throw new Error('엑셀(.xlsx) 또는 CSV(.csv) 파일을 선택해 주세요.')
}

function exampleTable(bank, institution, accountId) {
  const rows = sampleTransactions(institution, accountId)
  if (bank.id === 'gana') {
    return [
      ['거래일자', '적요', '입금액', '출금액', '거래후잔액'],
      ...rows.map(row => [row.date.replaceAll('-', '.'), row.memo, row.deposit || null, row.withdrawal || null, row.balance]),
    ]
  }
  if (bank.id === 'raon') {
    return [
      ['거래일자', '거래시간', '구분', '거래금액', '잔액', '내용'],
      ...rows.map(row => [row.date.replaceAll('-', ''), '10:00:00', row.deposit ? '입금' : '출금', row.deposit || row.withdrawal, row.balance, row.memo]),
    ]
  }
  return [
    ['다라은행 거래 명세'],
    ['조회 기간 2026년 11월'],
    ['거래일시', '거래내용', '거래금액', '잔액', '상대처'],
    ...rows.map(row => [row.date.replaceAll('-', '/') + ' 09:00', row.memo,
      row.deposit ? '+' + row.deposit : -row.withdrawal, row.balance, '']),
  ]
}

export async function sampleFile(bank, institution, accountId) {
  const { default: writeExcel } = await import('write-excel-file/browser')
  const table = exampleTable(bank, institution, accountId)
  const sheet = table.map(row => row.map(value => value == null ? null : { value, type: typeof value === 'number' ? Number : String }))
  const blob = await writeExcel(sheet, { sheet: '거래내역' }).toBlob()
  return new File([blob], bank.file, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function downloadReport(job, settings) {
  const header = ['거래일', '적요', '입금', '출금', '잔액', '거래처', '관', '항', '목', '사업', '재원', '결과', '상세']
  const rows = job.batch.rows.map((row, index) => {
    const { classification } = row
    const category = categoryFor(classification.categoryId)
    const result = job.run.results[index]
    return [row.date, row.memo, row.deposit, row.withdrawal, row.balance,
      settings.vendors.find(vendor => vendor.id === classification.vendorId)?.name ?? row.vendorCandidate,
      category?.group, category?.section, category?.item, classification.project, classification.fund,
      result.status === 'registered' ? '등록' : result.status === 'failed' ? '실패' : '건너뜀', result.message]
  })
  const csv = Papa.unparse([header, ...rows], { escapeFormulae: true })
  download(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), '회계입력_검수결과.csv')
}
