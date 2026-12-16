export const PROJECTS = ['기관 운영', '급식 지원', '정서·문화 지원', '이동 지원']
export const FUNDS = ['보조금', '후원금', '자체재원']
export const PERIOD = '2026년 11월'
export const STORAGE_KEY = 'gyeollok-demo-160007-v2'

export const CATEGORIES = [
  ['national', 'in', '보조금수입', '보조금수입', '국고보조금'],
  ['province', 'in', '보조금수입', '보조금수입', '시도보조금'],
  ['district', 'in', '보조금수입', '보조금수입', '시군구보조금'],
  ['donation', 'in', '후원금수입', '후원금수입', '지정후원금'],
  ['general', 'in', '후원금수입', '후원금수입', '비지정후원금'],
  ['fees', 'in', '사업수입', '사업수입', '이용료수입'],
  ['interest', 'in', '잡수입', '잡수입', '이자수입'],
  ['salary', 'out', '사무비', '인건비', '급여'],
  ['insurance', 'out', '사무비', '인건비', '사회보험부담비용'],
  ['utility', 'out', '사무비', '운영비', '공공요금'],
  ['vehicle', 'out', '사무비', '운영비', '차량비'],
  ['supplies', 'out', '사무비', '운영비', '수용비및수수료'],
  ['meals', 'out', '사업비', '운영비', '생계비(급식)'],
  ['program', 'out', '사업비', '프로그램사업비', '프로그램 재료비'],
].map(([id, direction, group, section, item]) => ({ id, direction, group, section, item }))
export const categoryFor = id => CATEGORIES.find(category => category.id === id)

export const INSTITUTIONS = [
  {
    id: 'moram',
    name: '모람별 어르신복지관',
    short: '모',
    accounts: [
      { id: 'operating', name: '운영비 계좌', last: '4521' },
      { id: 'support', name: '후원금 계좌', last: '6813' },
    ],
    prefix: '모람',
  },
  {
    id: 'saebom',
    name: '새봄결 지역아동센터',
    short: '새',
    accounts: [
      { id: 'operating', name: '운영비 계좌', last: '3078' },
      { id: 'support', name: '후원금 계좌', last: '9254' },
    ],
    prefix: '새봄',
  },
]

const vendorTemplates = [
  ['grant', '누리복지 지원단', '보조금'],
  ['region', '온새길 복지과', '보조금'],
  ['donors', '따스한잎 나눔회', '후원'],
  ['family', '이용자 공동 납부', '이용료'],
  ['team', '기관 급여 지급', '인건비'],
  ['insurance', '이음사회보험센터', '보험'],
  ['energy', '달빛 설비공급소', '공공요금'],
  ['meal', '들빛 식재료상회', '급식'],
  ['studio', '온점 공방', '프로그램'],
  ['fuel', '별숲 주유소', '차량'],
  ['office', '나루 문구창고', '사무용품'],
  ['bank', '기관 거래은행', '금융'],
]

const ruleTemplates = [
  ['국고보조', 'grant', 'national', 0, 0],
  ['시도보조', 'region', 'province', 0, 0],
  ['시군구보조', 'region', 'district', 0, 0],
  ['지정후원', 'donors', 'donation', 1, 1],
  ['비지정후원', 'donors', 'general', 0, 1],
  ['이용료', 'family', 'fees', 0, 2],
  ['예금이자', 'bank', 'interest', 0, 2],
  ['급여', 'team', 'salary', 0, 0],
  ['4대보험', 'insurance', 'insurance', 0, 0],
  ['전기요금', 'energy', 'utility', 0, 0],
  ['가스요금', 'energy', 'utility', 0, 0],
  ['수도요금', 'energy', 'utility', 0, 0],
  ['통신요금', 'energy', 'utility', 0, 0],
  ['급식', 'meal', 'meals', 1, 0],
  ['공방', 'studio', 'program', 2, 1],
  ['주유', 'fuel', 'vehicle', 3, 2],
  ['문구', 'office', 'supplies', 0, 2],
]

export function makeInstitutionSettings(institution) {
  return {
    vendors: vendorTemplates.map(([id, name, note]) => ({
      id,
      name: ['region', 'team', 'bank'].includes(id) ? institution.prefix + ' ' + name : name,
      note,
    })),
    rules: ruleTemplates.map(([keyword, vendorId, categoryId, project, fund], index) => ({
      id: 'seed-' + index, keyword, vendorId, categoryId, project: PROJECTS[project], fund: FUNDS[fund],
    })),
  }
}

const monthly = [
  [2, '국고보조 11월 운영비', 12800000],
  [2, '시도보조 11월 운영비', 4200000],
  [3, '시군구보조 11월 복지지원', 2800000],
  [3, '지정후원 11월 급식 지원', 700000],
  [4, '급식 쌀·잡곡 구매', -282000],
  [4, '문구 복사용지·봉투', -61200],
  [5, '이용료 11월 1차', 385000],
  [5, '전기요금 10월분', -264180],
  [6, '급식 제철 채소', -137500],
  [6, '별숲 차량 주유', -72000],
  [7, '비지정후원 따스한잎', 250000],
  [9, '공방 원예 교구', -128400],
  [9, '수도요금 10월분', -81390],
  [10, '온점 미술활동 재료', -96500],
  [10, '급식 두부·달걀', -94600],
  [11, '이용료 11월 2차', 315000],
  [11, '가스요금 10월분', -164750],
  [12, '별숲 차량 주유', -68100],
  [12, '이체 1102', -45000],
  [13, '급식 제철 과일', -114800],
  [13, '공방 도예 재료', -82300],
  [14, '지정후원 겨울 급식', 320000],
  [16, '통신요금 11월분', -87100],
  [16, '문구 프로그램 인쇄물', -70500],
  [17, '급식 육류·건어물', -251750],
  [17, '별숲 차량 주유', -75000],
  [18, '비지정후원 동행 나눔', 180000],
  [18, '공방 온실자재', -119000],
  [19, '급식 쌀·양념', -226000],
  [20, '4대보험 기관 부담분', -1332780],
  [20, '공방 색종이·천', -67400],
  [21, '이용료 11월 추가', 180000],
  [23, '온점 음악활동 교구', -71400],
  [23, '급식 잎채소·과일', -102740],
  [24, '별숲 차량 주유', -69000],
  [24, '정산 1124', 34000],
  [25, '11월 급여 복지팀', -7240000],
  [25, '11월 급여 운영팀', -3810000],
  [26, '문구 사무실 정리용품', -68900],
  [27, '급식 우유·간식', -123600],
  [30, '예금이자 11월', 4850],
  [30, '비지정후원 월말 모금', 275000],
]

export function sampleTransactions(institution, accountId) {
  let balance = accountId === 'support' ? 745100 : 2945320
  const factor = institution.id === 'saebom' ? 0.42 : 1
  const supportExtras = [
    [2, '비지정후원 한결 나눔', 92000], [3, '지정후원 급식 꾸러미', 140000],
    [5, '비지정후원 작은뜰 모금', 85000], [8, '지정후원 문화 체험', 240000],
    [11, '급식 운영 지원 재료', -53800], [15, '비지정후원 들꽃 모금', 120000],
    [18, '지정후원 제철 과일', 132000], [21, '급식 지원 두유', -49200],
    [22, '비지정후원 아침별 나눔', 57000], [26, '지정후원 겨울 간식', 150000],
  ]
  const lines = accountId === 'support'
    ? [...monthly.filter(([, memo]) => /후원|급식|공방|온점|이자|정산|이체/.test(memo)), ...supportExtras].sort((a, b) => a[0] - b[0])
    : monthly
  return lines.map(([day, memo, originalAmount]) => {
    const amount = Math.round(originalAmount * factor)
    balance += amount
    return {
      date: '2026-11-' + String(day).padStart(2, '0'),
      memo,
      deposit: Math.max(amount, 0),
      withdrawal: Math.max(-amount, 0),
      balance,
    }
  })
}

export const BANKS = [
  { id: 'gana', name: '가나은행형', type: '입금·출금 분리', detail: '입금과 출금이 각각 표시된 양식', file: '가나은행형_11월_거래내역.xlsx' },
  { id: 'dara', name: '다라은행형', type: '단일 금액 열', detail: '+ / − 부호로 입출금을 구분하는 양식', file: '다라은행형_11월_거래내역.xlsx' },
  { id: 'raon', name: '라온은행형', type: '구분 열 + 금액', detail: '‘구분’ 열에 입금/출금, 날짜는 숫자 8자리인 양식', file: '라온은행형_11월_거래내역.xlsx' },
]

export const fingerprint = row => JSON.stringify([row.date, row.memo.normalize('NFKC').replace(/\s/g, ''), row.deposit, row.withdrawal])
// 같은 날·같은 적요·같은 금액이라도 잔액이나 거래 시각이 다르면 다른 거래로 본다
export const matchesEntry = (entry, row) => entry.key === fingerprint(row) &&
  (entry.balance == null || row.balance == null || entry.balance === row.balance) &&
  (!entry.time || !row.time || entry.time === row.time)
export const ledgerEntry = row => ({ key: fingerprint(row), balance: row.balance, time: row.time ?? null })

export function initialState() {
  const settings = {}, ledger = {}
  for (const institution of INSTITUTIONS) {
    settings[institution.id] = makeInstitutionSettings(institution)
    for (const account of institution.accounts) {
      ledger[institution.id + ':' + account.id] = sampleTransactions(institution, account.id).slice(0, 2).map(ledgerEntry)
    }
  }
  return {
    institutionId: INSTITUTIONS[0].id,
    accounts: Object.fromEntries(INSTITUTIONS.map(institution => [institution.id, institution.accounts[0].id])),
    settings, ledger, jobs: {}, method: 'screen', manualSave: true, ai: true,
  }
}

const compact = value => value.normalize('NFKC').toLowerCase().replace(/\s/g, '')
const emptyClassification = { status: 'unclassified', vendorId: '', categoryId: '', project: '', fund: '' }

export function classify(row, settings, useAI) {
  const direction = row.deposit ? 'in' : 'out'
  const memo = compact(row.memo)
  if (/반납|내부이체|이체취소|환급|반환/.test(memo)) {
    return { ...emptyClassification, reason: '내부이체·반납 같은 거래는 담당자가 직접 정합니다' }
  }
  const rule = [...settings.rules].sort((a, b) => compact(b.keyword).length - compact(a.keyword).length)
    .find(item => categoryFor(item.categoryId)?.direction === direction && item.keyword.trim() && memo.includes(compact(item.keyword)))
  if (rule) {
    const { keyword, vendorId, categoryId, project, fund } = rule
    return { status: 'rule', vendorId, categoryId, project, fund, reason: '‘' + keyword + '’ 키워드 규칙' }
  }
  if (useAI && direction === 'out' && memo.includes('온점')) {
    return {
      status: 'suggested', vendorId: 'studio', categoryId: 'program', project: PROJECTS[2], fund: FUNDS[1],
      reason: '‘온점’과 활동 재료 표현을 바탕으로 제안 (모의 AI)',
    }
  }
  const candidate = compact(row.vendorCandidate ?? row.memo)
  const vendor = settings.vendors.find(item => [memo, candidate].some(value => value.includes(compact(item.name))))
  return { ...emptyClassification, vendorId: vendor?.id || '', reason: '일치하는 분류 규칙 없음' }
}

export const isConfirmed = classification => ['rule', 'manual'].includes(classification.status)
const moneyFormatter = new Intl.NumberFormat('ko-KR')
export const formatMoney = number => moneyFormatter.format(number)
export const summarize = rows => rows.reduce((sums, row) => ({
  deposit: sums.deposit + row.deposit, withdrawal: sums.withdrawal + row.withdrawal,
}), { deposit: 0, withdrawal: 0 })
