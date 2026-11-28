import { useEffect, useRef, type RefObject } from 'react'
import { inkStrip, makeStoryPrint } from './storyPrint'

type Point = [number, number, number]
type Color = [number, number, number]
type Sheet = (u: number, v: number, layer: number) => Point
type Pose = { surface: Sheet; yaw: number; pitch: number; scale: number; center: number }

const sheetCount = 7
const ivory: Color = [244, 225, 200]
const zinc: Color = [188, 160, 139]
const enamel: Color = [179, 53, 84]
const ink: Color = [113, 66, 72]
const materials = [ink, zinc, ivory, enamel, zinc, ivory, enamel]
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (x: number) => x * x * (3 - 2 * x)
const blend = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const difference = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

const fan: Sheet = (u, v, layer) => {
  const spread = layer / (sheetCount - 1)
  const hinge = -.47 + spread * 1.92
  const width = (u - .08) * 1.55
  const scallop = .09 * Math.sin(v * 1.5 + u * 3)
  return [
    -.33 + Math.cos(hinge) * width - spread * .79 + v * (.18 - spread * .18),
    v * (1.17 - u * .12) + (spread - .5) * .64 + Math.sin(u * Math.PI) * .12,
    Math.sin(hinge) * width + spread * .11 + u * u * (.25 + .15 * v) + scallop,
  ]
}

const divided: Sheet = (u, v, layer) => {
  const side = layer < 3 ? -1 : 1
  const slip = side * (.70 + (layer % 3) * .15)
  return [slip + (u - .5) * .57 + v * .12, v * (1.02 - u * .2) + (layer - 3) * .075, .18 + layer * .07 + side * u * .38]
}

const register: Sheet = (u, v, layer) => [
  (u - .5) * 2.65,
  (layer - 3) * .30 + v * .125 + .18 * Math.sin(u * Math.PI),
  .35 * Math.sin(u * Math.PI * 2 + layer * .52) + .14 * v,
]

const gathered: Sheet = (u, v, layer) => {
  const spread = (layer - 3) * .12
  return [(u - .5) * 1.66 + spread * .40, v * 1.06 + spread * .11 - u * .08,
    spread + (u - .5) * (.15 + layer * .11) + Math.sin(u * Math.PI) * .17]
}

const bound: Sheet = (u, v, layer) => [
  (u - .5) * 1.40 + (layer - 3) * .025 + v * .035,
  v * 1.04 - u * .08 + layer * .021,
  layer * .038 - u * .09 + .024 * Math.sin(u * Math.PI),
]

const poses: Pose[] = [
  { surface: fan, yaw: -.32, pitch: .29, scale: 1, center: .49 },
  { surface: divided, yaw: -.03, pitch: .10, scale: .91, center: .50 },
  { surface: register, yaw: -.32, pitch: .36, scale: .93, center: .50 },
  { surface: gathered, yaw: -.47, pitch: .24, scale: .94, center: .50 },
  { surface: bound, yaw: -.26, pitch: .11, scale: .90, center: .51 },
]
const stops = [0, .30, .59, .81, 1]
const rgb = (color: Color, light = 1) => `rgb(${color.map(channel => Math.max(0, Math.min(255, channel * light))).join(',')})`
const hash = (index: number) => (Math.sin(index * 112.37) * 45123.1) % 1

function makePaperGrain(width: number, height: number) {
  const paper = document.createElement('canvas')
  paper.width = Math.round(width / 2)
  paper.height = Math.round(height / 2)
  const ctx = paper.getContext('2d')
  if (!ctx) return paper
  ctx.strokeStyle = '#f8dec412'
  ctx.lineWidth = .49
  ctx.beginPath()
  const count = Math.round(width * height / 39)
  for (let i = 1; i <= count; i++) {
    const x = Math.abs(hash(i + .7)) * paper.width
    const y = Math.abs(hash(i + 4.5)) * paper.height
    ctx.moveTo(x, y); ctx.lineTo(x + .45 + Math.abs(hash(i)) * 2, y + .23)
  }
  ctx.stroke()
  return paper
}

function drawArtwork(ctx: CanvasRenderingContext2D, width: number, height: number, position: number, look: Point, grain: HTMLCanvasElement, print: ReturnType<typeof makeStoryPrint>, mobile: boolean) {
  const upper = stops.findIndex(stop => stop > position)
  const end = upper < 0 ? stops.length - 1 : Math.max(1, upper)
  const start = end - 1
  const fraction = clamp((position - stops[start]) / (stops[end] - stops[start]))
  const t = ease(clamp((fraction - .07) / .85))
  const scale = Math.min(width * .325, height * .345) * mix(poses[start].scale, poses[end].scale, t)
  const centerX = width * mix(poses[start].center, poses[end].center, t)
  const centerY = height * .47
  const yaw = mix(poses[start].yaw, poses[end].yaw, t) + look[0] * .22
  const pitch = mix(poses[start].pitch, poses[end].pitch, t) + look[1] * .14
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch)
  const plane = (u: number, v: number, layer: number) => blend(poses[start].surface(u, v, layer), poses[end].surface(u, v, layer), t)
  function project([x, y, z]: Point): Point {
    const side = x * cy + z * sy
    const deep = z * cy - x * sy
    const height = y * cx - deep * sx
    const depth = deep * cx + y * sx
    const lens = 4.7 / (4.7 - depth)
    return [centerX + side * scale * lens, centerY - height * scale * lens, depth]
  }

  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(grain, 0, 0, width, height)
  ctx.save()
  ctx.translate(centerX, centerY + scale * 1.09)
  ctx.scale(1, .23)
  const shadow = ctx.createRadialGradient(0, 0, scale * .17, 0, 0, scale * 1.41)
  shadow.addColorStop(0, '#17090cdd')
  shadow.addColorStop(1, '#17090c00')
  ctx.fillStyle = shadow
  ctx.fillRect(-scale * 1.45, -scale * 1.45, scale * 2.9, scale * 2.9)
  ctx.restore()

  const radius = scale * 1.45
  ctx.beginPath()
  ctx.arc(centerX, centerY, radius, Math.PI * .12, Math.PI * 1.87)
  ctx.moveTo(centerX - radius, centerY)
  ctx.lineTo(centerX + radius, centerY)
  ctx.moveTo(centerX, centerY - radius)
  ctx.lineTo(centerX, centerY + radius)
  ctx.strokeStyle = '#eac8aa44'
  ctx.lineWidth = .75
  ctx.stroke()
  ctx.beginPath()
  for (let tick = 0; tick < 48; tick++) {
    const a = tick / 48 * Math.PI * 2
    const outer = radius + (tick % 6 ? 3 : 8)
    ctx.moveTo(centerX + Math.cos(a) * radius, centerY + Math.sin(a) * radius)
    ctx.lineTo(centerX + Math.cos(a) * outer, centerY + Math.sin(a) * outer)
  }
  ctx.stroke()

  const strips = mobile ? 16 : 20
  const faces: { a: Point; b: Point; c: Point; d: Point; depth: number; u: number; layer: number; light: number }[] = []
  for (let layer = 0; layer < sheetCount; layer++) {
    let bottom = plane(0, -1, layer), top = plane(0, 1, layer)
    let a = project(bottom), d = project(top)
    for (let i = 1; i <= strips; i++) {
      const u = i / strips
      const next = plane(u, -1, layer), nextTop = plane(u, 1, layer)
      const b = project(next), c = project(nextTop)
      const [px, py, pz] = difference(next, bottom)
      const [qx, qy, qz] = difference(top, bottom)
      const nx = py * qz - pz * qy, ny = pz * qx - px * qz, nz = px * qy - py * qx
      const normal = Math.max(.001, Math.hypot(nx, ny, nz))
      const incident = Math.abs((nx * -.49 + ny * .32 + nz * .81) / normal)
      const glint = Math.pow(incident, 5) * .23
      const depth = (a[2] + b[2] + c[2] + d[2]) * .25
      const light = .52 + .36 * incident + glint + .010 * Math.sin(i * 10.1 + layer)
      faces.push({ a, b, c, d, depth, u, layer, light })
      bottom = next
      top = nextTop
      a = b
      d = c
    }
  }

  const coverReveal = ease(clamp((position - .80) / .16))
  faces.sort((a, b) => a.depth - b.depth)
  for (const { a, b, c, d, layer, light, u } of faces) {
    const material = materials[layer]
    const lamp = ctx.createLinearGradient(d[0], d[1], a[0], a[1])
    lamp.addColorStop(0, rgb(material, light * 1.09))
    lamp.addColorStop(.58, rgb(material, light))
    lamp.addColorStop(1, rgb(material, light * .81))
    ctx.beginPath()
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath()
    ctx.fillStyle = lamp
    ctx.fill()
    ctx.strokeStyle = lamp
    ctx.lineWidth = .65
    ctx.stroke()
    const imprint = layer === sheetCount - 1 ? coverReveal : 0
    if (u > .07 && u < .96) {
      inkStrip(ctx, print.records[layer], u - 1 / strips, u, a, b, c, d, (1 - imprint) * .86)
      inkStrip(ctx, print.cover, u - 1 / strips, u, a, b, c, d, imprint)
    }
    ctx.beginPath()
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(d[0], d[1]); ctx.lineTo(c[0], c[1])
    if (u === 1) { ctx.moveTo(b[0], b[1]); ctx.lineTo(c[0], c[1]) }
    ctx.strokeStyle = '#fff3e88f'
    ctx.lineWidth = .64
    ctx.stroke()

  }

  const border = Math.max(0, 1 - Math.abs(position - .30) / .17)
  if (border > 0) {
    ctx.globalAlpha = border
    ctx.setLineDash([2, 5])
    ctx.beginPath(); ctx.moveTo(centerX, centerY - radius); ctx.lineTo(centerX, centerY + radius)
    ctx.strokeStyle = '#eac4aa'
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 1
  }

  const trace = Math.max(0, 1 - Math.abs(position - .61) / .24)
  if (trace > 0) {
    ctx.globalAlpha = trace
    ctx.strokeStyle = '#f0c7ae'
    ctx.lineWidth = 1
    ctx.beginPath()
    const length = Math.round(clamp((position - .34) / .32) * 34)
    for (let i = 0; i <= length; i++) {
      const u = i / 34
      const [x, y] = project(plane(u, .38, 3))
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    }
    ctx.stroke()
    ctx.globalAlpha = 1
  }

}

export function StoryArt({ track }: { track: RefObject<HTMLDivElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    const root = track.current
    const ctx = element?.getContext('2d')
    if (!element || !root || !ctx) return
    const stage = root.querySelector<HTMLElement>('.story-stage')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = matchMedia('(pointer: fine)')
    let frame = 0
    let width = 0, height = 0, pixelRatio = 0, distance = 1, top = 0
    let grain: HTMLCanvasElement
    let print = makeStoryPrint()
    let disposed = false
    let visible = true
    let look: Point = [0, 0, 0]
    let previous = -1
    let lastPaint = -Infinity
    const draw = (time: number) => {
      frame = 0
      if (!visible || document.hidden || !width || !height) return
      const progress = clamp((window.scrollY - top) / distance)
      const nearest = stops.reduce((closest, stop, index) => Math.abs(stop - progress) < Math.abs(stops[closest] - progress) ? index : closest, 0)
      const display = reduced.matches ? stops[nearest] : progress
      if (previous === display) return
      if (time - lastPaint < 12) { schedule(); return }
      lastPaint = time
      previous = display
      root.dataset.beat = String(nearest)
      drawArtwork(ctx, width, height, display, look, grain, print, width < 430)
    }
    const schedule = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw) }
    const resize = () => {
      const bounds = element.getBoundingClientRect()
      const ratio = Math.min(devicePixelRatio, bounds.width < 430 ? 1.25 : 1.55)
      if (bounds.width !== width || bounds.height !== height || ratio !== pixelRatio) {
        width = bounds.width
        height = bounds.height
        pixelRatio = ratio
        element.width = Math.round(width * ratio)
        element.height = Math.round(height * ratio)
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        grain = makePaperGrain(width, height)
      }
      top = window.scrollY + root.getBoundingClientRect().top
      distance = Math.max(1, root.clientHeight - stage.clientHeight)
      previous = -1
      schedule()
    }
    const move = (event: PointerEvent) => {
      if (reduced.matches || !pointer.matches || event.pointerType === 'touch') return
      look = [event.clientX / innerWidth - .5, event.clientY / innerHeight - .5, 0]
      previous = -1
      schedule()
    }
    const reset = () => { look = [0, 0, 0]; previous = -1; schedule() }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule() })
    observer.observe(root)
    const sizes = new ResizeObserver(resize)
    sizes.observe(root)
    sizes.observe(element)
    resize()
    if (document.fonts.status === 'loading') void document.fonts.ready.then(() => {
      if (disposed) return
      print = makeStoryPrint()
      reset()
    })
    window.addEventListener('scroll', schedule, { passive: true })
    root.addEventListener('pointermove', move, { passive: true })
    root.addEventListener('pointerleave', reset)
    reduced.addEventListener('change', reset)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      disposed = true
      observer.disconnect()
      sizes.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', reset)
      reduced.removeEventListener('change', reset)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [track])
  return <canvas ref={canvas} className="story-canvas" />
}