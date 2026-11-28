const width = 512
const height = 640

const details = [
  ['Account summary', 'ACCOUNT BALANCE', '8,490.20', 'Opening balance', '8,220.06'],
  ['Transaction record', 'NET ACTIVITY', '270.14', 'Direct deposit', '+1,245.00'],
  ['Savings statement', 'ENDING BALANCE', '5,108.42', 'Savings transfer', '+250.00'],
  ['Monthly statement', 'CURRENT BALANCE', '1,240.00', 'Statement payment', '−170.49'],
  ['Credit history', 'PAYMENT TOTAL', '440.18', 'Payment received', '−85.56'],
  ['Account activity', 'AVAILABLE FUNDS', '3,240.00', 'Scheduled transfer', '−265.00'],
  ['Financial record', 'CLOSING BALANCE', '6,250.00', 'Deposit adjustment', '+90.85'],
]

function stock(paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  return canvas
}

export function makeStoryPrint() {
  const records = details.map(([title, label, value, firstItem, firstValue], index) => stock(context => {
    const reversed = [0, 3, 6].includes(index)
    const ink = reversed ? '#f9e7cfb5' : '#4e2335b5'
    context.strokeStyle = reversed ? '#f7d2b880' : '#73394961'
    context.fillStyle = ink
    const line = (y: number) => {
      context.beginPath()
      context.moveTo(53, y)
      context.lineTo(459, y)
      context.stroke()
    }
    context.font = '600 13px "DM Sans Variable", sans-serif'
    context.fillText('ILLUSTRATIVE RECORD', 53, 77)
    context.textAlign = 'right'
    context.fillText(`CB–0${14 + index} / 25`, 459, 77)
    context.textAlign = 'left'
    line(91)
    context.font = '400 40px "Instrument Serif", Georgia, serif'
    context.fillText(title, 53, 146)
    context.font = '600 13px "DM Sans Variable", sans-serif'
    context.fillText(label, 53, 191)
    context.font = '500 28px "DM Sans Variable", sans-serif'
    context.fillText(value, 53, 227)
    context.font = '500 13px "DM Sans Variable", sans-serif'
    context.textAlign = 'right'
    context.fillText('01 MAR – 30 MAR 2025', 459, 227)
    context.textAlign = 'left'
    line(255)
    context.fillText('DATE', 53, 277)
    context.fillText('REFERENCE / ACTIVITY', 134, 277)
    context.textAlign = 'right'
    context.fillText('AMOUNT', 459, 277)
    const items = [[firstItem, firstValue], ['Monthly adjustment', '24.50'], ['Scheduled transfer', '125.00'],
      ['Account payment', '80.71'], ['Closing entry', '0.00']]
    items.forEach(([item, amount], i) => {
      const y = 318 + i * 44
      line(y - 26)
      context.textAlign = 'left'
      context.fillText(`${String(3 + i * 6).padStart(2, '0')} MAR`, 53, y)
      context.fillText(item, 134, y)
      context.textAlign = 'right'
      context.fillText(amount, 459, y)
    })
    line(525)
    context.textAlign = 'left'
    context.fillText('SYNTHETIC / CREDITBRIDGE ARCHIVE', 53, 551)
  }))
  const cover = stock(context => {
    const gold = context.createLinearGradient(40, 60, 510, 460)
    gold.addColorStop(0, '#d4ad8b')
    gold.addColorStop(.42, '#fff0d2')
    gold.addColorStop(.70, '#f2d4ad')
    gold.addColorStop(1, '#ad775e')
    context.fillStyle = gold
    context.strokeStyle = gold
    context.lineWidth = 1.45
    context.strokeRect(44, 47, 424, 546)
    context.globalAlpha = .42
    context.strokeRect(52, 55, 408, 530)
    context.globalAlpha = 1
    context.save()
    context.translate(190, 134)
    context.scale(3.3, 3.3)
    context.lineWidth = 1.25
    context.stroke(new Path2D('M4 29V21a10 10 0 0 1 20 0v8M16 29v-8a10 10 0 0 1 20 0v8M4 33h32'))
    context.restore()
    context.textAlign = 'center'
    context.font = '600 54px "DM Sans Variable", sans-serif'
    context.fillText('CreditBridge', 256, 318)
    context.font = '400 56px "Instrument Serif", Georgia, serif'
    context.fillText('Credit Passport', 256, 381)
    context.beginPath()
    context.moveTo(188, 428); context.lineTo(324, 428); context.stroke()
    context.font = '600 15px "DM Sans Variable", sans-serif'
    context.fillText('FINANCIAL HISTORY ACROSS BORDERS', 256, 504)
  })
  return { records, cover }
}

type Projected = readonly number[]
export function inkStrip(context: CanvasRenderingContext2D, texture: HTMLCanvasElement,
  from: number, to: number, a: Projected, b: Projected, c: Projected, d: Projected, alpha: number) {
  if (alpha <= 0) return
  const x = Math.max(0, from * texture.width - .75)
  const span = Math.min(texture.width, to * texture.width + .75) - x
  context.save()
  context.clip()
  context.globalAlpha *= alpha
  context.transform((c[0] - d[0] + b[0] - a[0]) / 2, (c[1] - d[1] + b[1] - a[1]) / 2,
    a[0] - d[0], a[1] - d[1], d[0], d[1])
  context.drawImage(texture, x, 0, span, texture.height, -.012, 0, 1.024, 1)
  context.restore()
}
