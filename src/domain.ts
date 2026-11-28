export const countries = ['India', 'Philippines', 'Nigeria', 'Canada'] as const
export type Country = typeof countries[number]
const institutions: Record<Exclude<Country, 'Canada'>, readonly string[]> = {
  India: ['HDFC Bank', 'ICICI Bank', 'State Bank of India'],
  Philippines: ['Manila Harbor Bank', 'Luzon Community Credit', 'Pacific Bayan Savings'],
  Nigeria: ['Lagos Meridian Bank', 'Abuja Grove Credit', 'Niger Coast Savings'],
}
export type Profile = { name: string; email: string; country: Country; destination: 'Canada'; arrival: number }
export const initialProfile: Profile = { name: '', email: 'example@gmail.com', country: 'India', destination: 'Canada', arrival: 2025 }
export const accountTypes = ['Bank account', 'Credit card', 'Loan'] as const
export type AccountType = typeof accountTypes[number]
export type Payment = 'On time' | 'Delayed'
export type Account = {
  id: string; type: AccountType; institution: string; country: Country; balance: number; months: number
  limit: number | null; payments: Payment[]; label?: string; ending?: string; settled?: true
}
export const scenarios = [
  ['match', 'Matching documents'], ['mismatch', 'Name mismatch'], ['duplicate', 'Duplicate document'],
  ['expired', 'Expired document'], ['invalid', 'Invalid document'], ['flagged', 'Flagged document'],
] as const
export type Scenario = typeof scenarios[number][0]
export type Failure = Exclude<Scenario, 'match'> | 'interrupted'
export type FinancialScenario = Scenario | 'interrupted'
export const financialScenarios = [...scenarios, ['interrupted', 'Interrupted institution connection']] as const
export const originDocuments = {
  India: [{ title: 'PAN', code: 'SIM-IN-PAN', detail: 'Tax identity' }, { title: 'Aadhaar', code: 'SIM-IN-AA', detail: 'Identity document' }],
  Philippines: [{ title: 'PhilSys ID', code: 'SIM-PH-ID', detail: 'Identity document' }, { title: 'Tax ID', code: 'SIM-PH-TAX', detail: 'Tax identity' }],
  Nigeria: [{ title: 'National ID', code: 'SIM-NG-ID', detail: 'Identity document' }, { title: 'Tax ID', code: 'SIM-NG-TAX', detail: 'Tax identity' }],
  Canada: [],
} as const
export type Verification = { verified: boolean; message: string; document: string; originDocument?: string; date: string; kind?: 'financial' }
export type FinancialAuthorization = { country: Country; method: string; date: string }
export type Assessment = {
  score: number; rating: string; months: number; count: number; historyPoints: number; coveragePoints: number; date: string
}
export type Passport = {
  id: string; issued: string; name: string; email: string; country: Country; destination: 'Canada'; arrival: number
  verification: Verification; records: Account[]; assessment: Assessment
}
export const recipients = [
  { id: 'housing', name: 'Housing partner', email: 'demo-partner@example.com' },
  { id: 'community', name: 'Newcomer centre', email: 'demo-centre@example.com' },
  { id: 'advisor', name: 'Financial advisor', email: 'demo-advisor@example.com' },
] as const
export const shareScopes = [
  { id: 'summary', label: 'Identity and assessment', detail: 'Holder, verification and indicative result' },
  { id: 'full', label: 'Full Passport', detail: 'Summary plus issued account and repayment details' },
] as const
export type ShareScope = typeof shareScopes[number]['id']
export type Share = {
  id: string; passportId: string; recipient: { name: string; email: string }; scope: ShareScope
  created: string; expires: string; revoked: string | null
}
export type Activity = { id: string; title: string; detail: string; date: string }
export type Workspace = {
  profile: Profile | null; verification: Verification | null; historyLinked: boolean; originDocument: string | null
  accounts: Account[]; assessment: Assessment | null; passport: Passport | null; passportStale: boolean
  consent: boolean; shares: Share[]; activity: Activity[]
  financialAuthorization?: FinancialAuthorization
  previousIssues?: Passport[]
}

export const makeId = (): string => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
const iso = () => new Date().toISOString()
export const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()
export const money = (value: number) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
}).format(value)
export const dateLabel = (value: string) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' }).format(new Date(value))
export const points = (value: number) => new Intl.NumberFormat('en-CA', { maximumFractionDigits: 2 }).format(value)
export const assessmentBase = 525

export function emptyWorkspace(): Workspace {
  return {
    profile: null, verification: null, historyLinked: false, originDocument: null, accounts: [], assessment: null,
    passport: null, passportStale: false, consent: false, shares: [], activity: [],
  }
}

export const repaymentExample: Payment[] = ['On time', 'On time', 'On time', 'Delayed', ...Array<Payment>(8).fill('On time')]
const indiaRows: Account[] = [
  { id: 'hdfc-deposit', type: 'Bank account', institution: 'HDFC Bank', label: 'Savings account', ending: '2194', country: 'India', balance: 6250, months: 48, limit: null, payments: [] },
  { id: 'icici-deposit', type: 'Bank account', institution: 'ICICI Bank', label: 'Current account', ending: '6750', country: 'India', balance: 3240, months: 40, limit: null, payments: [] },
  { id: 'sbi-deposit', type: 'Bank account', institution: 'State Bank of India', label: 'Savings account', ending: '8932', country: 'India', balance: 1480, months: 24, limit: null, payments: [] },
  { id: 'hdfc-regalia', type: 'Credit card', institution: 'HDFC Bank', label: 'HDFC Regalia Credit Card', ending: '4829', country: 'India', balance: 0, months: 30, limit: 8000, payments: ['On time'], settled: true },
  { id: 'icici-coral', type: 'Credit card', institution: 'ICICI Bank', label: 'ICICI Coral Credit Card', ending: '1068', country: 'India', balance: 0, months: 36, limit: 5000, payments: ['On time'], settled: true },
]

export function originAccounts(country: Country): Account[] {
  if (country === 'Canada') return []
  if (country === 'India') return indiaRows.map(row => ({ ...row, payments: [...row.payments] }))
  const [bank, lender] = institutions[country]
  return [
    { id: 'origin-bank', type: 'Bank account', institution: bank, country, balance: 6250, months: 48, limit: null, payments: [] },
    { id: 'origin-card', type: 'Credit card', institution: lender, country, balance: 0, months: 36, limit: 5000, payments: Array<Payment>(12).fill('On time'), settled: true },
  ]
}

export function migrateSettledDemoRecords(workspace: Workspace): Workspace {
  const oldBalances: Record<string, number> = { 'hdfc-regalia': 1240, 'icici-coral': 870, 'origin-card': 1800 }
  function replacement(record: Account) {
    if (record.settled || record.balance !== oldBalances[record.id]) return undefined
    return originAccounts(record.country).find(sample => sample.id === record.id && sample.settled &&
      sample.type === record.type && sample.institution === record.institution && sample.months === record.months &&
      sample.limit === record.limit && sample.ending === record.ending)
  }

  const accounts = workspace.accounts.map(record => replacement(record) ?? record)
  const revised = accounts.some((record, index) => record !== workspace.accounts[index])
  const current = workspace.passport
  const archive = current && current.records.some(record => replacement(record)) ? current : null
  if (!revised && !archive) return workspace
  return {
    ...workspace, accounts: revised ? accounts : workspace.accounts,
    ...(archive ? {
      passport: null, passportStale: false, previousIssues: [archive, ...(workspace.previousIssues ?? [])],
      shares: workspace.shares.map(share => share.passportId === archive.id && shareStatus(share) === 'Active'
        ? { ...share, revoked: iso() } : share),
    } : {}),
  }
}

export const failureDetails: Record<Failure, { title: string; reason: string; recovery: string }> = {
  mismatch: { title: 'Holder details differ', reason: 'The name on the selected document does not match the other holder record.', recovery: 'Choose matching synthetic document details and try again.' },
  duplicate: { title: 'Duplicate document detected', reason: 'Two synthetic submissions point to the same document record.', recovery: 'Choose a different prepared document or use the matching scenario.' },
  expired: { title: 'Document has expired', reason: 'The prepared document is outside its validity period.', recovery: 'Choose a current synthetic document and try again.' },
  invalid: { title: 'Document could not be read', reason: 'The prepared document failed the simulated integrity check.', recovery: 'Choose a valid synthetic document before trying again.' },
  flagged: { title: 'Document flagged for review', reason: 'The prepared document carries a simulated review flag.', recovery: 'Choose a cleared synthetic document or use the matching scenario.' },
  interrupted: { title: 'Institution connection interrupted', reason: 'The simulated institution link closed before it returned any records.', recovery: 'Try the authorized connection again to retrieve your records.' },
}

export function authorizeFinancialDocument(profile: Profile, scenario: FinancialScenario, document: string): Failure | null {
  if (!originDocuments[profile.country].some(item => item.title === document)) return 'invalid'
  return scenario === 'match' ? null : scenario
}

export function authorizeConnection(workspace: Workspace, profile: Profile, method: string): Workspace {
  if (workspace.profile !== profile || authorizeFinancialDocument(profile, 'match', method)) return workspace
  const date = iso()
  const next: Workspace = {
    ...workspace, financialAuthorization: { country: profile.country, method, date },
    verification: workspace.historyLinked && workspace.originDocument === method && workspace.verification?.verified
      ? workspace.verification : { verified: true, kind: 'financial', document: method, date, message: 'Financial identity verified in simulation.' },
  }
  if (workspace.historyLinked && workspace.originDocument !== method) {
    return log(invalidatePassport({ ...next, originDocument: null, historyLinked: false, accounts: [], assessment: null }),
      'Financial connection authorized', `${profile.country} · ${method}`)
  }
  return log(next, 'Financial connection authorized', `${profile.country} · ${method}`)
}

export function completeRetrieval(workspace: Workspace, profile: Profile, authorization: FinancialAuthorization): Workspace {
  if (workspace.profile !== profile || workspace.financialAuthorization !== authorization || authorization.country !== profile.country ||
    !workspace.verification?.verified || authorizeFinancialDocument(profile, 'match', authorization.method)) return workspace
  const records = workspace.historyLinked && workspace.originDocument === authorization.method ? workspace.accounts : originAccounts(authorization.country)
  if (!records.length) return workspace
  return log({ ...workspace, originDocument: authorization.method, historyLinked: true, accounts: records },
    'Financial history connected', `${records.length} records · ${profile.country}`)
}

export function totals(records: Account[]) {
  return records.reduce((sum, row) => {
    if (row.type === 'Bank account') sum.deposits += row.balance
    else if (row.settled && row.balance === 0) sum.settled += 1
    else sum.outstanding += row.balance
    sum.months = Math.max(sum.months, row.months)
    return sum
  }, { deposits: 0, settled: 0, outstanding: 0, months: 0 })
}

export function creditHistory(summary: ReturnType<typeof totals>): [label: string, value: string] {
  return summary.outstanding > 0 ? ['Outstanding balances', money(summary.outstanding) + ' USD']
    : ['Settled credit accounts', String(summary.settled)]
}

export function repaymentSummary(payments: Account['payments']) {
  return payments.length ? `${payments.filter(payment => payment === 'On time').length} of ${payments.length} on time` : 'No repayment data'
}

export function calculateAssessment(records: Account[], date = iso()): Assessment | null {
  if (!records.length) return null
  const months = totals(records).months
  const count = records.length
  const historyPoints = Math.min(months, 120) * 1.05
  const coveragePoints = Math.min(count, 5) * 24
  const score = Math.min(790, Math.round(assessmentBase + historyPoints + coveragePoints))
  const rating = score >= 720 ? 'Strong indicative history' : score >= 640 ? 'Developing indicative history' : 'Building your history'
  return { score, rating, months, count, historyPoints, coveragePoints, date }
}

export function issuePassport(profile: Profile, verification: Verification, assessment: Assessment, records: Account[], date = iso(), id = makeId()): Passport {
  return {
    id: 'CB-' + id.replaceAll('-', '').slice(0, 8).toUpperCase(), issued: date,
    ...profile, verification: { ...verification },
    records: records.map(record => ({ ...record, payments: [...record.payments] })), assessment: { ...assessment },
  }
}

export function log(workspace: Workspace, title: string, detail: string, date = iso()): Workspace {
  return { ...workspace, activity: [{ id: makeId(), title, detail, date }, ...workspace.activity].slice(0, 30) }
}

export function shareStatus(share: Share, now = Date.now()): 'Active' | 'Expired' | 'Revoked' {
  if (share.revoked) return 'Revoked'
  return Date.parse(share.expires) <= now ? 'Expired' : 'Active'
}

export function revokeActive(shares: Share[], date = iso()): Share[] {
  return shares.map(share => shareStatus(share, Date.parse(date)) === 'Active' ? { ...share, revoked: date } : share)
}

export function changeConsent(workspace: Workspace, consent: boolean): Workspace {
  if (workspace.consent === consent) return workspace
  return log({ ...workspace, consent, shares: consent ? workspace.shares : revokeActive(workspace.shares) },
    consent ? 'Sharing consent enabled' : 'Sharing consent withdrawn',
    consent ? 'Local sharing is available.' : 'Active local permissions were revoked.')
}

export function invalidatePassport(workspace: Workspace): Workspace {
  return { ...workspace, passportStale: Boolean(workspace.passport), shares: revokeActive(workspace.shares) }
}

export function migrateFinancialConnection(workspace: Workspace): Workspace {
  const { profile, verification, originDocument, financialAuthorization } = workspace
  if (verification?.kind === 'financial' && profile && financialAuthorization?.country === profile.country &&
    financialAuthorization.method === verification.document && !authorizeFinancialDocument(profile, 'match', financialAuthorization.method)) return workspace
  if (verification?.originDocument && verification.verified && profile && originDocument && workspace.historyLinked &&
    !authorizeFinancialDocument(profile, 'match', originDocument)) {
    return { ...workspace, financialAuthorization: { country: profile.country, method: originDocument, date: verification.date } }
  }
  if (verification?.originDocument && verification.verified && !workspace.historyLinked && !financialAuthorization) return workspace
  if (!verification && !workspace.historyLinked && !financialAuthorization) return workspace
  return invalidatePassport({ ...workspace, verification: null, financialAuthorization: undefined, accounts: [], originDocument: null, historyLinked: false, assessment: null })
}

export function reviseProfile(workspace: Workspace, profile: Profile): Workspace {
  const previous = workspace.profile
  if (!previous || (previous.name === profile.name && previous.email === profile.email && previous.country === profile.country &&
    previous.arrival === profile.arrival && previous.destination === profile.destination)) return workspace
  const identityChanged = normalize(previous.name) !== normalize(profile.name) || previous.country !== profile.country || previous.destination !== profile.destination
  return log(invalidatePassport({
    ...workspace, profile,
    ...(identityChanged ? { verification: null, financialAuthorization: undefined } : {}),
    ...(identityChanged ? { accounts: [], originDocument: null, historyLinked: false, assessment: null } : {}),
  }), 'Profile updated', identityChanged ? 'Verify and authorize a new financial connection.'
    : 'Any previous Passport keeps the details captured at issuance.')
}

export const journey = [
  { title: 'Begin your journey', action: 'Create Profile', href: '/start' },
  { title: 'Connect your financial history', action: 'Connect financial history', href: '/app/credit' },
  { title: 'Prepare your records', action: 'Open Credit', href: '/app/credit' },
  { title: 'Review and estimate', action: 'Review financial history', href: '/app/credit' },
  { title: 'Generate your Credit Passport', action: 'Generate Credit Passport', href: '/app/credit#assessment' },
  { title: 'Carry your story forward', action: 'View Credit Passport', href: '/app/passport?open=1' },
] as const

export function milestones(workspace: Workspace) {
  return [Boolean(workspace.profile), Boolean(workspace.financialAuthorization), workspace.historyLinked,
    Boolean(workspace.assessment), Boolean(workspace.passport && !workspace.passportStale)]
}

export function verificationLabel(verification: Verification) {
  if (!verification.verified) return 'Unverified'
  if (verification.kind === 'financial') return 'Financial identity verified in simulation'
  return verification.originDocument ? 'Cross-border match in simulation' : 'Canadian match in simulation'
}

export function passportText(passport: Passport) {
  const summary = totals(passport.records)
  const [historyLabel, historyValue] = creditHistory(summary)
  return [
    'CreditBridge Credit Passport — academic demonstration', passport.id,
    `Issued: ${dateLabel(passport.issued)}`, `Holder: ${passport.name}`, `Origin: ${passport.country}`,
    `Destination: ${passport.destination} · Arrival: ${passport.arrival}`,
    `Illustrative score: ${passport.assessment.score} / 850`, passport.assessment.rating,
    `Records: ${passport.records.length}`, `${verificationLabel(passport.verification)} · ${[passport.verification.originDocument, passport.verification.document].filter(Boolean).join(' / ')}`,
    `Total deposits: ${money(summary.deposits)} USD`, `${historyLabel}: ${historyValue}`,
    `Recorded repayments: ${repaymentSummary(passport.records.flatMap(record => record.payments))}`,
    'Synthetic data. Academic illustration only.',
  ].join('\n')
}