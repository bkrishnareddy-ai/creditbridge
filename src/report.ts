import { assessmentBase, creditHistory, dateLabel, money, points, repaymentExample, repaymentSummary, totals, verificationLabel, type Passport, type ShareScope } from './domain'

type ReportRow = [label: string, value: string]

export function issuedReport(passport: Passport, scope: ShareScope = 'full') {
  const { assessment, records, verification } = passport
  const identity: ReportRow[] = [
    ['Holder', passport.name], ['Origin', passport.country], ['Destination', passport.destination],
    ['Arrival year', String(passport.arrival)], ['Passport reference', passport.id], ['Issue date', dateLabel(passport.issued)],
    ['Verification', verificationLabel(verification)],
  ]
  if (scope === 'full') identity.push(['Profile email', passport.email])
  const factors: ReportRow[] = [
    ['Starting value', String(assessmentBase)],
    ['Longest account history', `${assessment.months} months at 1.05 points per month (120-month cap): +${points(assessment.historyPoints)}`],
    ['Account coverage', `${assessment.count} records at 24 points per record (five-record cap): +${assessment.coveragePoints}`],
  ]
  const summary = totals(records)
  const financialPosition: ReportRow[] = [
    ['Total deposits', money(summary.deposits) + ' USD'], creditHistory(summary),
    ['Financial accounts', String(records.length)], ['Longest account history', `${summary.months} months`],
    ['Recorded repayments', repaymentSummary(records.flatMap(record => record.payments))],
  ]
  const financial = scope === 'full' ? {
    overview: financialPosition,
    institutions: [...new Set(records.map(record => record.institution))],
    accounts: records.map(record => ({
      name: record.label ?? record.type,
      institution: record.institution,
      settled: record.settled && record.balance === 0,
      balance: record.settled && record.balance === 0 ? null : money(record.balance) + ' USD',
      type: record.type,
      months: `${record.months} months`,
      repayment: repaymentSummary(record.payments),
      observations: record.payments.map((payment, index) => `${index + 1}. ${payment}`).join(' · '),
      limit: record.limit === null ? null : money(record.limit),
      utilization: record.limit && !record.settled ? `${Math.round(record.balance / record.limit * 100)}%` : null,
    })),
    originExample: passport.country === 'India'
      ? `Separate India source illustration: 768 / 900; ${repaymentSummary(repaymentExample)}. This example is independent of the issued accounts and assessment.`
      : null,
  } : null
  return { identity, factors, financial, score: `${assessment.score} / 850`, rating: assessment.rating, assessed: dateLabel(assessment.date) }
}