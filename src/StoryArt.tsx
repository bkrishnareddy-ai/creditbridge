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

function mapCover(ctx: CanvasRenderingContext2D, texture: HTMLCanvasElement, [tl, tr, br, bl]: Point[], opacity: number) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(tl[0], tl[1]); ctx.lineTo(tr[0], tr[1]); ctx.lineTo(br[0], br[1]); ctx.lineTo(bl[0], bl[1]); ctx.closePath()
  ctx.clip()
  ctx.globalAlpha = opacity
  const triangle = (origin: Point, right: Point, lower: Point, fourth: Point, opposite: boolean) => {
    ctx.save()
    const clip = opposite ? [right, fourth, lower] : [origin, right, lower]
    const center = clip.reduce(([x, y], p) => [x + p[0] / 3, y + p[1] / 3], [0, 0])
    ctx.beginPath()
    clip.forEach(([x, y], i) => {
      const px = x + (x - center[0]) * .009, py = y + (y - center[1]) * .009
      if (i) ctx.lineTo(px, py)
      else ctx.moveTo(px, py)
    })
    ctx.closePath()
    ctx.clip()
    const x = [(right[0] - origin[0]) / texture.width, (right[1] - origin[1]) / texture.width] as const
    const y = [(lower[0] - origin[0]) / texture.height, (lower[1] - origin[1]) / texture.height] as const
    ctx.transform(x[0], x[1], y[0], y[1], origin[0], origin[1])
    ctx.drawImage(texture, 0, 0)
    ctx.restore()
  }
  triangle(tl, tr, bl, br, false)
  const inferred: Point = [tr[0] + bl[0] - br[0], tr[1] + bl[1] - br[1], 0]
  triangle(inferred, tr, bl, br, true)
  ctx.restore()
}

function drawArtwork(ctx: CanvasRenderingContext2D, width: number, height: number, position: number, look: Point, grain: HTMLCanvasElement, print: ReturnType<typeof makeStoryPrint>, mobile: boolean) {
  const upper = stops.findIndex(stop => stop > position)
  const end = upper < 0 ? stops.length - 1 : Math.max(1, upper)
  const start = end - 1
  const fraction = clamp((position - stops[start]) / (stops[end] - stops[start]))
  const t = ease(mobile ? fraction : clamp((fraction - .07) / .85))
  const scale = Math.min(width * (mobile ? .32 : .325), height * (mobile ? .387 : .345)) * mix(poses[start].scale, poses[end].scale, t)
  const centerX = width * (mix(poses[start].center, poses[end].center, t) + (mobile ? .025 * (1 - clamp(position / .30)) : 0))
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

  const strips = mobile ? 16 : width < 430 ? 16 : 20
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
    const material = layer > 0 && layer < sheetCount - 1 ? blend(materials[layer], ivory, coverReveal) : materials[layer]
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
    }
    ctx.beginPath()
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.moveTo(d[0], d[1]); ctx.lineTo(c[0], c[1])
    if (u === 1) { ctx.moveTo(b[0], b[1]); ctx.lineTo(c[0], c[1]) }
    ctx.strokeStyle = '#fff3e88f'
    ctx.lineWidth = .64
    ctx.stroke()

  }

  if (coverReveal > 0) {
    const layer = sheetCount - 1
    const corners = [project(plane(0, 1, layer)), project(plane(1, 1, layer)), project(plane(1, -1, layer)), project(plane(0, -1, layer))]
    mapCover(ctx, print.cover, corners, coverReveal)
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

const mobileQuery = '(max-width: 650px)'
const settleAt = .86
const actionAt = .92
const crossingAt = .27

function mobileRange(root: HTMLElement, shell: HTMLElement) {
  const scroller = document.scrollingElement ?? document.documentElement
  const viewport = window.visualViewport
  const usable = Math.max(scroller.clientHeight, (viewport?.height ?? innerHeight) + (viewport?.offsetTop ?? 0))
  const start = root.getBoundingClientRect().top + window.scrollY
  const end = Math.min(start + root.clientHeight - shell.clientHeight, scroller.scrollHeight - usable)
  return { start, distance: Math.max(1, end - start), bottom: scroller.scrollHeight - scroller.clientHeight }
}

export function jumpMobileStory(root: HTMLElement, chapter: 'opening' | 'crossing') {
  if (!matchMedia(mobileQuery).matches) return false
  const shell = root.querySelector<HTMLElement>('.story-frame')
  if (!shell) return false
  const { start, distance } = mobileRange(root, shell)
  window.scrollTo({ top: chapter === 'opening' ? start : start + distance * settleAt * .35,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  return true
}

export function StoryArt({ track }: { track: RefObject<HTMLDivElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    const root = track.current
    const ctx = element?.getContext('2d')
    if (!element || !root || !ctx) return
    const stage = root.querySelector<HTMLElement>('.story-stage')!
    const shell = root.querySelector<HTMLElement>('.story-frame')!
    const script = root.querySelector<HTMLElement>('.story-script')!
    const footer = root.nextElementSibling as HTMLElement | null
    const action = root.querySelector<HTMLElement>('.story-enter')!
    const play = root.querySelector<HTMLButtonElement>('.story-play')!
    const passportLink = root.querySelector<HTMLAnchorElement>('.story-passport-link')!
    const copies = Array.from(script.querySelectorAll<HTMLElement>('.story-copy'))
    const compact = matchMedia(mobileQuery)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = matchMedia('(pointer: fine)')
    const visual = window.visualViewport
    const alongside = matchMedia('(orientation: landscape) and (min-width: 500px) and (max-height: 430px)')
    let frame = 0
    let playback = 0
    const stopPlayback = () => { cancelAnimationFrame(playback); playback = 0 }
    const playbackRange = () => {
      if (compact.matches) {
        const { start, distance, bottom } = mobileRange(root, shell)
        return { distance, target: Math.min(bottom, start + distance * .99) }
      }
      const scroller = document.scrollingElement ?? document.documentElement
      const end = Math.min(distance, finish + action.offsetHeight + 24)
      return { distance: end, target: Math.min(scroller.scrollHeight - scroller.clientHeight, top + end) }
    }
    const playStory = () => {
      if (playback) return
      const range = playbackRange()
      const origin = window.scrollY
      const end = range.target
      if (end <= origin) return
      if (reduced.matches) {
        window.scrollTo({ top: end, behavior: 'instant' })
        return
      }
      const duration = Math.max(1350, 7600 * (end - origin) / range.distance) / 1.1
      const began = performance.now()
      const tick = (now: number) => {
        const { target } = playbackRange()
        const progress = clamp((now - began) / duration)
        window.scrollTo({ top: mix(origin, target, ease(progress)), behavior: 'instant' })
        playback = progress < 1 ? requestAnimationFrame(tick) : 0
      }
      playback = requestAnimationFrame(tick)
    }
    const followPassport = (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      playStory()
    }
    let width = 0, height = 0, pixelRatio = 0, distance = 1, top = 0, finish = 1
    let grain: HTMLCanvasElement
    let print: ReturnType<typeof makeStoryPrint> | undefined
    let disposed = false
    let visible = true
    let look: Point = [0, 0, 0]
    let previous = -1
    const draw = () => {
      frame = 0
      if ((!visible && !compact.matches) || document.hidden || !width || !height) return
      const offset = window.scrollY - top
      const crossing = distance * .64
      let progress = offset > crossing ? mix(.64, 1, clamp((offset - crossing) / (finish - crossing))) : clamp(offset / distance)
      let chapter = 0
      if (compact.matches) {
        const range = mobileRange(root, shell)
        const atEnd = window.scrollY > 0 && window.scrollY >= range.bottom - 2
        const travelled = (window.scrollY - range.start) / range.distance
        progress = atEnd ? 1 : clamp(travelled / settleAt)
        chapter = atEnd || travelled >= actionAt ? 2 : progress >= crossingAt ? 1 : 0
        const crossingEdge = crossingAt * settleAt
        const crossingExit = travelled > actionAt - .05
        const opacity = chapter === 0 ? clamp((crossingEdge - travelled) / .05)
          : chapter === 1 ? Math.min(clamp((travelled - crossingEdge) / .05), clamp((actionAt - travelled) / .05))
          : atEnd ? 1 : clamp((travelled - actionAt) / .065)
        const reveal = reduced.matches ? 1 : ease(opacity)
        root.style.setProperty('--story-copy-alpha', String(reveal))
        root.style.setProperty('--story-copy-offset', `${(1 - reveal) * (chapter === 0 || (chapter === 1 && crossingExit) ? -8 : 8)}px`)
      }
      const nearest = stops.reduce((closest, stop, index) => Math.abs(stop - progress) < Math.abs(stops[closest] - progress) ? index : closest, 0)
      const still = compact.matches ? (progress === 1 ? 1 : chapter ? .59 : 0) : stops[nearest]
      const display = reduced.matches ? still : progress
      if (previous !== display) {
        previous = display
        root.dataset.beat = String(nearest)
        element.dataset.progress = String(display)
        print ??= makeStoryPrint()
        drawArtwork(ctx, width, height, display, look, grain, print, compact.matches)
      }
      if (compact.matches) {
        const active = ['opening', 'crossing', 'closing'][chapter]
        if (root.dataset.mobileChapter !== active) root.dataset.mobileChapter = active
      } else {
        const viewport = innerHeight
        root.toggleAttribute('data-story-action-visible', action.getBoundingClientRect().top < viewport)
        const captions = copies.map(copy => {
          const section = copy.parentElement!.getBoundingClientRect()
          const start = section.top + copy.offsetTop
          const span = viewport * .19
          const enter = ease(clamp((viewport - start) / span))
          const exit = ease(clamp((start + copy.offsetHeight) / span))
          return { copy, alpha: reduced.matches ? 1 : enter * exit, shift: reduced.matches ? 0 : 12 * (exit - enter) }
        })
        captions.forEach(({ copy, alpha, shift }) => {
          copy.style.setProperty('--story-desktop-alpha', String(alpha))
          copy.style.setProperty('--story-desktop-offset', `${shift}px`)
        })
      }
    }
    const schedule = () => { if (!frame && (visible || compact.matches) && !document.hidden) frame = requestAnimationFrame(draw) }
    const resize = () => {
      if (compact.matches) {
        // The pinned frame must fit above the footer even when browser chrome takes space.
        const viewport = visual?.scale === 1 ? Math.min(innerHeight, visual.height) : innerHeight
        const caption = alongside.matches ? 0 : script.offsetHeight
        const gap = Number.parseFloat(getComputedStyle(stage).marginBottom) || 0
        const cap = `${Math.max(132, Math.floor(viewport - caption - gap - (footer?.offsetHeight ?? 0) - 18))}px`
        if (shell.style.getPropertyValue('--story-clearance') !== cap) shell.style.setProperty('--story-clearance', cap)
      }
      const bounds = element.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      const cap = compact.matches ? Math.min(1.95, Math.sqrt(525_000 / (bounds.width * bounds.height))) : bounds.width < 430 ? 1.25 : 1.55
      const ratio = Math.min(devicePixelRatio || 1, cap)
      if (bounds.width !== width || bounds.height !== height || ratio !== pixelRatio) {
        width = bounds.width
        height = bounds.height
        pixelRatio = ratio
        element.width = Math.round(width * ratio)
        element.height = Math.round(height * ratio)
        ctx.setTransform(compact.matches ? element.width / width : ratio, 0, 0, compact.matches ? element.height / height : ratio, 0, 0)
        grain = makePaperGrain(width, height)
      }
      top = window.scrollY + root.getBoundingClientRect().top
      distance = Math.max(1, root.clientHeight - stage.clientHeight)
      finish = Math.max(distance * .68, Math.min(distance, window.scrollY - top + action.getBoundingClientRect().top - innerHeight - 12))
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
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible && frame && !compact.matches) { cancelAnimationFrame(frame); frame = 0 }
      else schedule()
    })
    observer.observe(element)
    const sizes = new ResizeObserver(resize)
    sizes.observe(root)
    sizes.observe(element)
    sizes.observe(script)
    if (footer) sizes.observe(footer)
    resize()
    if (document.fonts.status === 'loading') void document.fonts.ready.then(() => {
      if (disposed) return
      print = undefined
      reset()
    })
    window.addEventListener('scroll', schedule, { passive: true })
    play.addEventListener('click', playStory)
    passportLink.addEventListener('click', followPassport)
    window.addEventListener('wheel', stopPlayback, { passive: true })
    window.addEventListener('pointerdown', stopPlayback, { passive: true })
    window.addEventListener('keydown', stopPlayback)
    root.addEventListener('pointermove', move, { passive: true })
    root.addEventListener('pointerleave', reset)
    reduced.addEventListener('change', reset)
    compact.addEventListener('change', resize)
    window.addEventListener('resize', resize, { passive: true })
    visual?.addEventListener('resize', resize, { passive: true })
    visual?.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('visibilitychange', schedule)
    return () => {
      disposed = true
      observer.disconnect()
      sizes.disconnect()
      cancelAnimationFrame(frame)
      stopPlayback()
      play.removeEventListener('click', playStory)
      passportLink.removeEventListener('click', followPassport)
      window.removeEventListener('wheel', stopPlayback)
      window.removeEventListener('pointerdown', stopPlayback)
      window.removeEventListener('keydown', stopPlayback)
      window.removeEventListener('scroll', schedule)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', reset)
      reduced.removeEventListener('change', reset)
      compact.removeEventListener('change', resize)
      window.removeEventListener('resize', resize)
      visual?.removeEventListener('resize', resize)
      visual?.removeEventListener('scroll', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [track])
  return <canvas ref={canvas} className="story-canvas" />
}
