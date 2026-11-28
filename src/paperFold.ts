import { creditHistory, dateLabel, money, repaymentSummary, totals, type Passport } from './domain'
import { fitWords } from './textFit'

export type Leaf = { title: string; label: string; rows: [string, string][]; note?: string; journey?: { origin: string; destination: string } }
export type Spread = { left: Leaf; right: Leaf; firstPage: number; label: string }

export function paginate(passport: Passport): Spread[] {
  const summary = totals(passport.records)
  return [
    { firstPage: 1, label: 'Identity & estimate',
      left: { label: 'Identity', title: passport.name, rows: [
        ['Origin and destination', `${passport.country} → ${passport.destination}`],
        ['Arrival year', String(passport.arrival)],
        ['Verification', passport.verification.verified ? 'Verified in simulation' : 'Unverified'],
        ['Passport reference', passport.id], ['Issued', dateLabel(passport.issued)],
      ] },
      right: { label: 'Canadian Credit Equivalent', title: `${passport.assessment.score} / 850`, rows: [
        ['Assessment category', passport.assessment.rating], ['Longest account history', `${passport.assessment.months} months`],
        ['Account coverage', `${passport.assessment.count} connected accounts`],
      ], note: 'Illustrative assessment only' },
    },
    { firstPage: 3, label: 'Finances & journey',
      left: { label: 'Financial summary · USD', title: 'Financial position', rows: [
        ['Total deposits', money(summary.deposits)], creditHistory(summary),
        ['Financial accounts', String(passport.records.length)], ['Longest history', `${summary.months} months`],
        ['Recorded repayments', repaymentSummary(passport.records.flatMap(record => record.payments))],
      ] },
      right: { label: 'CreditBridge', title: 'Document notes',
        rows: [['Prepared for', passport.name], ['Issue reference', passport.id]],
        note: 'Academic prototype · Synthetic records',
        journey: { origin: passport.country, destination: passport.destination } },
    },
  ]
}

type Vertex = { x: number; y: number; z: number }
type Point = { x: number; y: number }
export type Fold = { progress: number; direction: 1 | -1; pull: number }
export type FoldMetrics = { bend: number; front: number; back: number; shade: number }
const palette = { ink: '#32101b', burgundy: '#761f37', ivory: '#fffaf1', graphite: '#61545a', rule: '#d6c7c8' }

function wrapText(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const result: string[] = []
  let line = ''
  for (const word of value.split(' ')) {
    const combined = line ? line + ' ' + word : word
    if (ctx.measureText(combined).width <= width || !line) line = combined
    else { result.push(line); line = word }
  }
  if (line) result.push(line)
  return result
}

function printJourney(ctx: CanvasRenderingContext2D, journey: NonNullable<Leaf['journey']>, width: number, height: number, margin: number) {
  const from = width * .18, to = width * .82
  const y = height * .64
  ctx.strokeStyle = '#ac825f'
  ctx.lineWidth = .9
  for (let track = 0; track < 3; track++) {
    ctx.globalAlpha = track === 1 ? .86 : .33
    ctx.beginPath()
    ctx.moveTo(from, y)
    ctx.bezierCurveTo(width * .38, y + height * (.06 - track * .034), width * .56, y - height * (.108 - track * .016), to, y - height * .025)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = palette.burgundy
  for (const [x, baseline] of [[from, y], [to, y - height * .025]]) {
    ctx.beginPath(); ctx.arc(x, baseline, Math.max(1.3, width * .008), 0, 2 * Math.PI); ctx.fill()
  }
  ctx.textAlign = 'center'
  ctx.font = `600 ${Math.max(8, width * .041)}px "DM Sans Variable", sans-serif`
  ctx.fillText(journey.origin, from, height * .70, width * .30)
  ctx.fillText(journey.destination, to, height * .70, width * .30)
  ctx.textAlign = 'left'
  ctx.fillStyle = palette.ink
  ctx.font = `400 ${Math.max(12, width * .075)}px "Instrument Serif", Georgia, serif`
  ctx.fillText('Your financial story travels with you.', margin, height * .83, width - margin * 2)
}

export function printLeaf(leaf: Leaf, width: number, height: number, pageNumber?: number) {
  const sheet = document.createElement('canvas')
  const scale = Math.min(2.5, Math.max(1.6, devicePixelRatio))
  sheet.width = Math.max(1, Math.round(width * scale)); sheet.height = Math.max(1, Math.round(height * scale))
  const ctx = sheet.getContext('2d')!
  ctx.setTransform(sheet.width / width, 0, 0, sheet.height / height, 0, 0)
  const margin = width * .087
  const contentWidth = width - margin * 2
  ctx.fillStyle = palette.ivory
  ctx.fillRect(0, 0, width, height)
  const light = ctx.createLinearGradient(0, 0, width, height)
  light.addColorStop(0, '#e8d7c790')
  light.addColorStop(.52, '#ffffff00')
  light.addColorStop(1, '#d6c7c84a')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = palette.rule
  ctx.strokeRect(margin * .42, margin * .42, width - margin * .84, height - margin * .84)
  ctx.fillStyle = '#704d3e13'
  for (let i = 0; i < 850; i++) {
    const x = ((i * 2791) % 941) / 941 * width
    const y = ((i * 4537) % 997) / 997 * height
    ctx.fillRect(x, y, .75, .45)
  }
  const labelSize = Math.max(9.5, width * .034)
  const valueSize = Math.max(10.5, width * .041)
  const title = fitWords(ctx, leaf.title, contentWidth, Math.max(18, width * .124), 2,
    size => `400 ${size}px "Instrument Serif", Georgia, serif`)
  const titleSize = title.size
  const labelY = margin + labelSize
  ctx.fillStyle = palette.burgundy
  ctx.font = `650 ${labelSize}px "DM Sans Variable", sans-serif`
  ctx.fillText(leaf.label, margin, labelY, contentWidth)
  ctx.fillStyle = palette.ink
  ctx.font = `400 ${titleSize}px "Instrument Serif", Georgia, serif`
  const titleY = labelY + titleSize + 3
  title.lines.forEach((line, index) => ctx.fillText(line, margin, titleY + index * titleSize * .94))
  const bodyY = titleY + (title.lines.length - 1) * titleSize * .94 + Math.max(11, height * .046)
  const rowSpace = Math.min(height * .18, (height - bodyY - margin - 12) / leaf.rows.length)
  for (const [index, [label, value]] of leaf.rows.entries()) {
    const y = bodyY + index * rowSpace
    ctx.strokeStyle = palette.rule
    ctx.beginPath(); ctx.moveTo(margin, y); ctx.lineTo(width - margin, y); ctx.stroke()
    ctx.fillStyle = palette.graphite
    ctx.font = `${labelSize}px "DM Sans Variable", sans-serif`
    ctx.fillText(label, margin, y + labelSize + 2, contentWidth)
    ctx.fillStyle = palette.ink
    ctx.font = `620 ${valueSize}px "DM Sans Variable", sans-serif`
    ctx.fillText(value, margin, y + labelSize + valueSize + 3, contentWidth)
  }
  if (leaf.journey) printJourney(ctx, leaf.journey, width, height, margin)
  ctx.fillStyle = palette.graphite
  ctx.font = `${labelSize}px "DM Sans Variable", sans-serif`
  if (leaf.note) wrapText(ctx, leaf.note, contentWidth).slice(0, 2).forEach((line, i) =>
    ctx.fillText(line, margin, height - margin - (1 - i) * labelSize, contentWidth))
  if (pageNumber !== undefined) ctx.fillText(String(pageNumber).padStart(2, '0'), width - margin * 1.9, height - margin * .62)
  return sheet
}

function triangle(ctx: CanvasRenderingContext2D, texture: HTMLCanvasElement, from: Point[], to: Point[], shade: number) {
  const [a, b, c] = from
  const [d, e, f] = to
  const ux = b.x - a.x, uy = b.y - a.y, vx = c.x - a.x, vy = c.y - a.y
  const det = ux * vy - uy * vx
  if (Math.abs(det) < .01) return
  const xx = ((e.x - d.x) * vy - (f.x - d.x) * uy) / det
  const yx = ((e.y - d.y) * vy - (f.y - d.y) * uy) / det
  const xy = ((f.x - d.x) * ux - (e.x - d.x) * vx) / det
  const yy = ((f.y - d.y) * ux - (e.y - d.y) * vx) / det
  const center = { x: (d.x + e.x + f.x) / 3, y: (d.y + e.y + f.y) / 3 }
  ctx.save()
  ctx.beginPath()
  for (const [i, point] of to.entries()) {
    const len = Math.max(1, Math.hypot(point.x - center.x, point.y - center.y))
    const x = point.x + (point.x - center.x) * .25 / len
    const y = point.y + (point.y - center.y) * .25 / len
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath(); ctx.clip()
  ctx.save()
  ctx.transform(xx, yx, xy, yy, d.x - xx * a.x - xy * a.y, d.y - yx * a.x - yy * a.y)
  ctx.drawImage(texture, 0, 0)
  ctx.restore()
  if (shade > .006) {
    ctx.fillStyle = `rgba(54,24,26,${shade})`
    const left = Math.min(d.x, e.x, f.x) - 2, top = Math.min(d.y, e.y, f.y) - 2
    ctx.fillRect(left, top, Math.max(d.x, e.x, f.x) - left + 2, Math.max(d.y, e.y, f.y) - top + 2)
  }
  ctx.restore()
}

export function paintFold(ctx: CanvasRenderingContext2D, width: number, height: number, pad: number,
  fold: Fold, front: HTMLCanvasElement, back: HTMLCanvasElement): FoldMetrics {
  const cols = 21
  const rows = 5
  const { progress, direction, pull } = fold
  // Traverse the same crease with the same numbered faces in both directions.
  const phase = Math.PI * (direction === 1 ? progress : 1 - progress)
  const arc = Math.sin(phase)
  const curl = arc * 1.33
  const focus = width * 8
  const spine = width + pad
  const vertices: Vertex[][] = Array.from({ length: rows + 1 }, (_, y) => {
    const heightFraction = y / rows
    const verticalTension = pull * (heightFraction - .28) * arc * .92
    const edgePull = pull * arc * height * .1 * heightFraction
    const positions: Vertex[] = [{ x: 0, z: 0, y: heightFraction * height }]
    for (let n = 1; n <= cols; n++) {
      const part = (n - .5) / cols
      const angle = phase + curl * (Math.pow(part, 1.7) - .22) + verticalTension * part
      const before = positions[n - 1]
      positions.push({ x: before.x + width / cols * Math.cos(angle),
        z: before.z + width / cols * Math.sin(angle),
        y: heightFraction * height + edgePull * (n / cols) ** 1.25 })
    }
    return positions
  })
  function project(v: Vertex) {
    const scale = focus / (focus - v.z)
    return { x: spine + v.x * scale, y: pad + height / 2 + (v.y - height / 2) * scale }
  }

  ctx.clearRect(0, 0, width * 2 + 2 * pad, height + 2 * pad)
  const projected = vertices.map(row => row.map(project))
  let faceFront = 0, faceBack = 0
  const facets = []
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const a = vertices[row][col], b = vertices[row][col + 1], c = vertices[row + 1][col], d = vertices[row + 1][col + 1]
    const to = [projected[row][col], projected[row][col + 1], projected[row + 1][col], projected[row + 1][col + 1]]
    const [p, q, r, s] = to
    // The camera sees each side according to its projected winding.
    const winding = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) +
      (s.x - r.x) * (s.y - q.y) - (s.y - r.y) * (s.x - q.x)
    const isFront = winding >= 0
    if (isFront) faceFront++; else faceBack++
    facets.push({ row, col, isFront, depth: (a.z + b.z + c.z + d.z) / 4, to, orientation: b.x - a.x })
  }
  facets.sort((a, b) => a.depth - b.depth)
  for (const { row, col, isFront, to, orientation } of facets) {
    const texture = isFront ? front : back
    const u = (i: number) => (isFront ? i / cols : 1 - i / cols) * texture.width
    const v = (i: number) => i / rows * texture.height
    const from = [{ x: u(col), y: v(row) }, { x: u(col + 1), y: v(row) },
      { x: u(col), y: v(row + 1) }, { x: u(col + 1), y: v(row + 1) }]
    const shade = Math.min(.29, .23 * (1 - Math.abs(orientation) / (width / cols)))
    triangle(ctx, texture, [from[0], from[1], from[2]], [to[0], to[1], to[2]], shade)
    triangle(ctx, texture, [from[2], from[1], from[3]], [to[2], to[1], to[3]], shade)
  }
  return { bend: curl, front: faceFront, back: faceBack, shade: arc * .52 }
}