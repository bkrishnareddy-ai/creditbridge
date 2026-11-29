export const coverWidth = 512
export const coverHeight = 640

const arch = (i: number) => {
  const x = 52 + i * 15
  return new Path2D(`M${x} ${500 - i * 3} Q${x + 11} ${440 - i * 7} ${x + 61} ${381 - i * 4}
    C${x + 119} ${311 - i * 3} ${x + 178} ${306 + i * 5} ${x + 239} ${368 + i * 8}
    C${x + 277} ${406 + i * 7} ${x + 305} ${459 + i * 5} 537 ${493 + i * 4}`)
}

let stock: HTMLCanvasElement | undefined

export function coverStock() {
  if (stock) return stock
  const canvas = document.createElement('canvas')
  canvas.width = coverWidth * 2
  canvas.height = coverHeight * 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)

  const cloth = ctx.createLinearGradient(0, 0, 512, 640)
  cloth.addColorStop(0, '#522536')
  cloth.addColorStop(.49, '#3c1728')
  cloth.addColorStop(1, '#240f1b')
  ctx.fillStyle = cloth
  ctx.fillRect(0, 0, 512, 640)
  const light = ctx.createRadialGradient(345, 249, 24, 360, 253, 402)
  light.addColorStop(0, '#bd757430')
  light.addColorStop(1, '#4b273300')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 512, 640)

  let seed = 917
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const tone of ['#efbda512', '#17081042']) {
    ctx.fillStyle = tone
    for (let i = 0; i < 6500; i++) {
      const x = noise() * 512, y = noise() * 640
      ctx.fillRect(x, y, .45 + noise() * 2.25, .45)
    }
  }

  const foil = ctx.createLinearGradient(85, 500, 375, 280)
  foil.addColorStop(0, '#a4635f')
  foil.addColorStop(.35, '#ad726a')
  foil.addColorStop(.7, '#f3d4aa')
  foil.addColorStop(.9, '#c89176')
  foil.addColorStop(1, '#975766')
  for (let i = 12; i >= 0; i--) {
    const relief = arch(i)
    ctx.save()
    ctx.translate(2, 5)
    ctx.strokeStyle = '#1d0b16aa'
    ctx.lineWidth = i < 4 ? 10.5 : 5
    ctx.stroke(relief)
    ctx.restore()
    ctx.strokeStyle = i % 3 === 0 ? foil : '#a66a767d'
    ctx.lineWidth = i === 0 ? 4.8 : i < 7 ? 2.2 : 1.15
    ctx.stroke(relief)
  }

  ctx.fillStyle = '#200d1990'
  ctx.fillRect(0, 0, 21, 640)
  ctx.fillStyle = '#ab71785a'
  ctx.fillRect(21, 0, 1.1, 640)
  ctx.fillStyle = '#dec2a72c'
  ctx.fillRect(3, 0, 1, 640)
  ctx.fillStyle = '#ca9c8175'
  ctx.fillRect(53, 535, 405, 1)
  return stock = canvas
}

export function paintBrandEdition(ctx: CanvasRenderingContext2D) {
  ctx.drawImage(coverStock(), 0, 0, coverWidth, coverHeight)
  ctx.fillStyle = '#f3dac1'
  ctx.strokeStyle = '#e8bc9a'
  ctx.save()
  ctx.translate(51, 46)
  ctx.lineWidth = 2
  ctx.stroke(new Path2D('M4 29V21a10 10 0 0 1 20 0v8M16 29v-8a10 10 0 0 1 20 0v8M4 33h32'))
  ctx.restore()
  ctx.font = '640 22px "DM Sans Variable", sans-serif'
  ctx.fillText('CreditBridge', 100, 77)
  ctx.font = '400 82px "Instrument Serif", Georgia, serif'
  ctx.fillText('Credit', 52, 168)
  ctx.fillText('Passport', 52, 236)
  ctx.font = '600 17px "DM Sans Variable", sans-serif'
  ctx.fillText('FINANCIAL HISTORY ACROSS BORDERS', 54, 579)
}