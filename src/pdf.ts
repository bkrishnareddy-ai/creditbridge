import { jsPDF } from 'jspdf'
import type { Passport } from './domain'
import { issuedReport } from './report'

export function downloadPassport(passport: Passport) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const report = issuedReport(passport)
  const financial = report.financial!
  const left = 18
  const right = 192
  const ink = '#32101b'
  const muted = '#61545a'
  const brand = '#761f37'
  const paper = '#f8f3ed'
  const rule = '#d6c7c8'
  const ivory = '#fffdf9'

  function text(value: string, x: number, y: number, size: number, color = ink, weight: 'normal' | 'bold' = 'normal') {
    doc.setFont('helvetica', weight).setFontSize(size).setTextColor(color).text(value, x, y)
  }
  function display(value: string, x: number, y: number, size: number, color = ink) {
    doc.setFont('helvetica', 'bold').setFontSize(size).setTextColor(color).text(value, x, y)
  }
  function paragraph(value: string, x: number, y: number, width: number, size = 9) {
    doc.setFont('helvetica', 'normal').setFontSize(size).setTextColor(muted)
    const lines = doc.splitTextToSize(value, width) as string[]
    doc.text(lines, x, y, { lineHeightFactor: 1.3 })
    return lines.length * size * .46
  }
  function line(y: number) {
    doc.setDrawColor(rule).setLineWidth(.25).line(left, y, right, y)
  }
  function section(title: string, y: number) {
    display(title, left, y, 22)
    line(y + 4)
  }

  doc.setProperties({ title: `CreditBridge financial report — ${passport.id}`, subject: 'Academic demonstration using synthetic data' })
  doc.setFillColor(ink).rect(0, 0, 210, 53, 'F')
  text('CREDITBRIDGE', left, 17, 11, ivory, 'bold')
  text(passport.id, 162, 17, 10, ivory)
  display('Financial report', left, 39, 38, ivory)

  section('Issued identity', 68)
  report.identity.forEach(([label, value], index) => {
    const x = index % 2 === 0 ? left : 110
    const y = 80 + Math.floor(index / 2) * 14
    text(label, x, y, 8, muted)
    paragraph(value, x, y + 5, 81, 10)
  })

  section('Financial position', 144)
  doc.setFillColor(paper).rect(left, 151, right - left, 35, 'F')
  financial.overview.forEach(([label, value], index) => {
    const x = left + 5 + index % 3 * 58
    const y = 159 + Math.floor(index / 3) * 15
    text(label, x, y, 8, muted)
    text(value, x, y + 6, 11, ink, 'bold')
  })

  section('Canadian equivalent', 201)
  display(report.score, left, 220, 29, brand)
  text(report.rating, 81, 214, 12, ink, 'bold')
  text(`Illustrative result  /  Assessed ${report.assessed}`, 81, 220, 9, muted)
  report.factors.forEach(([label, value], index) => {
    const y = 231 + index * 7
    text(label, left, y, 9, ink, 'bold')
    text(value, 76, y, 9, muted)
  })
  paragraph('Savings, credit history and repayments support this profile. The score uses account age and coverage, rounded and capped at 790.', left, 255, 174)

  doc.addPage()
  function ledgerHeading(continued = false) {
    text(`CREDITBRIDGE  /  ${passport.id}`, left, 18, 9, brand, 'bold')
    section(continued ? 'Account records continued' : 'Retrieved account records', 32)
    if (continued) return 48
    const institutionHeight = paragraph(financial.institutions.join('  /  '), left, 44, 174, 9)
    return 44 + institutionHeight + 11
  }

  let y = ledgerHeading()
  for (const record of financial.accounts) {
    doc.setFont('helvetica', 'normal').setFontSize(8)
    const observationLines = record.observations ? (doc.splitTextToSize(record.observations, 165) as string[]).length : 0
    const bandHeight = 27 + observationLines * 3.68
    if (y + bandHeight > 265) {
      doc.addPage()
      y = ledgerHeading(true)
    }
    text(record.institution, left, y, 8, brand, 'bold')
    text(record.name, left, y + 6, 11, ink, 'bold')
    doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(ink).text(record.settled ? 'Settled in full' : record.balance ?? '', right, y + 6, { align: 'right' })
    text(`${record.type}  /  ${record.months}`, left, y + 12, 9, muted)
    if (record.limit) text(record.settled ? `Historical credit limit: ${record.limit} USD` :
      `Limit: ${record.limit} USD   /   Utilization: ${record.utilization ?? 'n/a'}`, 105, y + 12, 8, muted)
    text(`Repayment: ${record.repayment}`, left, y + 17, 8, muted)
    if (record.observations) paragraph(record.observations, left, y + 22, 165, 8)
    line(y + bandHeight - 5)
    y += bandHeight
  }
  if (financial.originExample) {
    if (y > 246) { doc.addPage(); y = ledgerHeading(true) }
    paragraph(financial.originExample, left, y + 1, 174, 8)
  }

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    line(274)
    text('Synthetic data. Academic illustration only. No official credit bureau score or lending decision.', left, 281, 8, muted)
    doc.text(`${page} / ${pages}`, right, 281, { align: 'right' })
  }
  doc.save(`creditbridge-${passport.id.toLowerCase()}.pdf`)
}