import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Book, BookOpen, CornerUpLeft, CornerUpRight } from 'lucide-react'
import type { Passport } from './domain'
import { cinemaEase, Cover, studioEase, TiltSurface } from './JourneyMotion'
import { paginate, paintFold, printLeaf, type Leaf } from './paperFold'
import { FitName } from './FitName'
import { Hardcover } from './Hardcover'
import './passport-book.css'

type Sheet = { leaf: Leaf; number?: number }
type Turn = { from: number; to: number; direction: 1 | -1; hard: boolean }
type PointerDrag = { id: number; x: number; y: number; start: number; direction?: 1 | -1; moved: boolean }
type Playback = { stop: () => void }

const limit = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const duration = (distance: number, hard: boolean) => (hard ? .81 : .65) * (.48 + distance * .52)
const pageLabel = (number: number) => String(number).padStart(2, '0')
const phoneReader = '(max-width: 680px)'

function LeafPage({ sheet }: { sheet: Sheet }) {
  const { leaf, number } = sheet
  return <article aria-label={`Page ${number}: ${leaf.journey ? 'Closing page' : leaf.label}`}>
    <p>{leaf.label}</p>
    <h2>{number === 1 ? <FitName name={leaf.title} /> : leaf.title}</h2>
    
    {leaf.rows.length > 0 && <dl>{leaf.rows.map(([term, value], index) => <div key={index}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>}
    {leaf.journey && <><p>{leaf.journey.origin} → {leaf.journey.destination}</p><p>Your financial story travels with you.</p></>}
    {leaf.note && <p>{leaf.note}</p>}
  </article>
}

export function PassportBook({ passport, initiallyOpen = false, awaitingHandoff = false }: {
  passport: Passport; initiallyOpen?: boolean; awaitingHandoff?: boolean
}) {
  const spreads = useMemo(() => paginate(passport), [passport])
  const reduce = useReducedMotion()
  const [spread, setSpread] = useState(initiallyOpen && reduce ? 1 : 0)
  const [turn, setTurn] = useState<Turn | null>(null)
  const [readingSide, setReadingSide] = useState<'left' | 'right'>('left')
  const openingRequested = useRef(initiallyOpen && !reduce)
  const book = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const leftPaper = useRef<HTMLCanvasElement>(null)
  const rightPaper = useRef<HTMLCanvasElement>(null)
  const coverPaper = useRef<HTMLCanvasElement>(null)
  const textures = useRef(new Map<Leaf, HTMLCanvasElement>())
  const dimensions = useRef({ width: 0, height: 0 })
  const pointer = useRef<PointerDrag | null>(null)
  const running = useRef<Turn | null>(null)
  const position = useRef({ progress: 0, pull: 0 })
  const paint = useRef<() => void>(() => {})
  const animation = useRef<Playback | null>(null)
  const raf = useRef(0)
  const swallowClick = useRef(false)

  useEffect(() => () => {
    animation.current?.stop()
    if (raf.current) cancelAnimationFrame(raf.current)
  }, [])

  function leaf(index: number, side: 'left' | 'right'): Sheet | undefined {
    if (!index) return undefined
    const item = spreads[index - 1]
    return { leaf: item[side], number: item.firstPage + (side === 'right' ? 1 : 0) }
  }

  function queuePaint() {
    if (raf.current) return
    raf.current = requestAnimationFrame(() => { raf.current = 0; paint.current() })
  }

  const current = spreads[spread - 1]
  const previous = leaf(spread, 'left')
  const following = leaf(spread, 'right')
  const coverSpread = turn?.hard ? turn.from || turn.to : spread || 1
  const coverInside = leaf(coverSpread, 'left')!
  const earlier = turn ? Math.min(turn.from, turn.to) : spread
  const later = turn ? Math.max(turn.from, turn.to) : spread
  const left = turn?.hard ? undefined : leaf(earlier, 'left')
  const right = leaf(turn?.hard ? coverSpread : later, 'right')

  useLayoutEffect(() => {
    const wrapper = frame.current!
    const overlay = canvas.current!
    const context = overlay.getContext('2d')
    let disposed = false
    let width = 0, height = 0, pad = 0
    let front: HTMLCanvasElement | undefined, back: HTMLCanvasElement | undefined
    function imprint(sheet: Sheet) {
      const existing = textures.current.get(sheet.leaf)
      if (existing) return existing
      const page = printLeaf(sheet.leaf, width, height, sheet.number)
      textures.current.set(sheet.leaf, page)
      return page
    }
    function setPaper(destination: HTMLCanvasElement, sheet?: Sheet) {
      if (!sheet) return
      const texture = imprint(sheet)
      destination.width = texture.width
      destination.height = texture.height
      destination.getContext('2d')?.drawImage(texture, 0, 0)
    }
    function draw() {
      const { progress, pull } = position.current
      const openness = turn?.hard ? (turn.from ? 1 - progress : progress) : Number(spread > 0)
      if (!turn || turn.hard) {
        wrapper.style.setProperty('--book-open', String(openness))
        wrapper.style.setProperty('--cover-angle', `${-180 * openness}deg`)
      }
      if (!turn || turn.hard || !context || !front || !back) {
        wrapper.style.setProperty('--fold-shade', turn?.hard ? String(Math.sin(progress * Math.PI) * .23) : '0')
        wrapper.style.setProperty('--fold-light', '62%')
        return
      }
      const result = paintFold(context, width, height, pad, { progress, pull, direction: turn.direction }, front, back)
      wrapper.style.setProperty('--fold-shade', String(result.shade))
      const sheetPosition = turn.direction === 1 ? progress : 1 - progress
      wrapper.style.setProperty('--fold-light', `${68 - sheetPosition * 27}%`)
      overlay.dataset.progress = progress.toFixed(3)
      overlay.dataset.sheetPosition = sheetPosition.toFixed(3)
      overlay.dataset.curvature = result.bend.toFixed(3)
      overlay.dataset.frontFacets = String(result.front)
      overlay.dataset.backFacets = String(result.back)
      overlay.dataset.pull = pull.toFixed(3)
    }
    function resize(force = false) {
      const nextWidth = wrapper.clientWidth / 2
      const nextHeight = wrapper.clientHeight
      if (!nextWidth || !nextHeight || (!force && nextWidth === width && nextHeight === height)) return
      width = nextWidth
      height = nextHeight
      if (dimensions.current.width !== width || dimensions.current.height !== height) {
        textures.current.clear()
        dimensions.current = { width, height }
      }
      setPaper(leftPaper.current!, left)
      setPaper(rightPaper.current!, right)
      setPaper(coverPaper.current!, coverInside)
      if (turn && !turn.hard && context) {
        pad = Math.ceil(width * .21)
        const wide = width * 2 + pad * 2, tall = height + pad * 2
        // Budget the moving sheet, including its overscan, separately from the cached paper textures.
        const mobileCap = Math.max(1.25, Math.min(2.15, Math.sqrt(535_000 / (wide * tall))))
        const scale = Math.min(matchMedia(phoneReader).matches ? mobileCap : 1.65, window.devicePixelRatio || 1)
        overlay.width = Math.round(wide * scale); overlay.height = Math.round(tall * scale)
        overlay.style.width = `${wide}px`; overlay.style.height = `${tall}px`
        overlay.style.left = overlay.style.top = `${-pad}px`
        context.setTransform(scale, 0, 0, scale, 0, 0)
        front = imprint(leaf(earlier, 'right')!)
        back = imprint(leaf(later, 'left')!)
      }
      draw()
    }
    paint.current = draw
    const observer = new ResizeObserver(() => resize())
    observer.observe(wrapper)
    resize()
    if (document.fonts.status === 'loading') void document.fonts.ready.then(() => {
      if (disposed) return
      textures.current.clear()
      resize(true)
    })
    return () => { disposed = true; observer.disconnect(); paint.current = () => {} }
  }, [turn, spread, spreads])

  function begin(next: number) {
    if (running.current || next === spread || next < 0 || next > spreads.length) return null
    const direction = next > spread ? 1 : -1
    const flight: Turn = {
      from: spread, to: next, direction, hard: !spread || !next,
    }
    running.current = flight
    position.current = { progress: 0, pull: 0 }
    setTurn(flight)
    return flight
  }

  function finish(target: number) {
    running.current = null
    setReadingSide('left')
    setSpread(target)
    setTurn(null)
  }

  function settle(flight: Turn, committed: boolean) {
    const end = committed ? 1 : 0
    if (reduce) { finish(committed ? flight.to : flight.from); return }
    const start = position.current.progress
    const pull = position.current.pull
    animation.current?.stop()
    animation.current = animate(start, end, {
      duration: duration(Math.abs(end - start), flight.hard), ease: flight.hard ? studioEase : cinemaEase,
      onUpdate: progress => {
        position.current = { progress, pull: pull * (1 - Math.abs(progress - start) / Math.max(.001, Math.abs(end - start))) }
        queuePaint()
      },
      onComplete: () => {
        position.current = { progress: end, pull: 0 }
        paint.current()
        finish(committed ? flight.to : flight.from)
      },
    })
  }

  function turnTo(next: number) {
    if (next === spread || next < 0 || next > spreads.length || running.current) return
    if (document.activeElement?.matches('.passport-physical-frame :focus-visible')) book.current?.focus({ preventScroll: true })
    if (reduce) { setReadingSide('left'); setSpread(next); return }
    const flight = begin(next)
    if (flight) settle(flight, true)
  }

  useEffect(() => {
    if (awaitingHandoff || !openingRequested.current) return
    openingRequested.current = false
    turnTo(1)
  }, [awaitingHandoff])

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const gesture = pointer.current
    if (!gesture || gesture.id !== event.pointerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!gesture.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * .74) return
      gesture.direction ??= dx < 0 ? 1 : -1
      const next = spread + gesture.direction
      if (next < 0 || next > spreads.length) return
      gesture.moved = true
      swallowClick.current = true
      if (event.currentTarget.hasPointerCapture(event.pointerId) === false) event.currentTarget.setPointerCapture(event.pointerId)
      if (!reduce) begin(next)
    }
    if (reduce || !running.current) return
    const width = Math.max(1, frame.current!.clientWidth / 2)
    position.current = { progress: limit(-dx * gesture.direction! / (width * 1.05), .02, .98),
      pull: limit(dy / Math.max(1, frame.current!.clientHeight) * 2.1, -.9, .9) }
    queuePaint()
  }

  function releasePointer(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const gesture = pointer.current
    if (!gesture || gesture.id !== event.pointerId) return
    pointer.current = null
    if (!gesture.moved) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    const distance = (gesture.x - event.clientX) * gesture.direction!
    if (reduce) {
      if (!cancelled && distance > 39) turnTo(spread + gesture.direction!)
      return
    }
    const flight = running.current
    if (!flight) return
    const fast = distance > 40 && distance / Math.max(1, performance.now() - gesture.start) > .30
    settle(flight, !cancelled && (position.current.progress > .31 || fast))
  }

  const pageCount = spreads.length * 2
  const pageRange = current
    ? `${pageLabel(current.firstPage)}–${pageLabel(current.firstPage + 1)} / ${pageLabel(pageCount)}`
    : `${pageCount} pages`

  return <section className="passport-reader" ref={book} tabIndex={0} aria-label="Credit Passport booklet" onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'Escape') {
      if (event.key === 'Escape' && !spread) return
      event.preventDefault()
      turnTo(event.key === 'Escape' || event.key === 'Home' ? 0 : spread + (event.key === 'ArrowRight' ? 1 : -1))
    }
  }}>
    <div className="passport-physical-stage" onPointerDown={event => {
      if (running.current || event.button !== 0) return
      swallowClick.current = false
      const corner = (event.target as Element).closest<HTMLButtonElement>('[data-corner]')
      if (!corner && event.pointerType !== 'touch') return
      pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: performance.now(),
        direction: corner ? Number(corner.dataset.corner) as 1 | -1 : undefined, moved: false }
    }} onPointerMove={movePointer} onPointerUp={releasePointer} onPointerCancel={event => releasePointer(event, true)}
    onClickCapture={event => { if (swallowClick.current && event.detail > 0) { event.preventDefault(); event.stopPropagation(); swallowClick.current = false } }}>
      <div className="passport-physical-orbit" aria-hidden="true" />
      <TiltSurface className="passport-physical-tilt" locked={!!turn}>
        <div className="passport-physical-frame" data-turn={turn?.direction ?? ''} data-hard={Boolean(turn?.hard)}
          data-open={spread > 0} data-handoff={awaitingHandoff} ref={frame}>
          <div className="bound-book" aria-hidden="true">
            <span className="binding-left" /><span className="binding-right" /><span className="book-gutter" />
          </div>
          <canvas ref={leftPaper} className="bound-leaf bound-left" hidden={!left} aria-hidden="true" />
          <canvas ref={rightPaper} className="bound-leaf bound-right" hidden={!right} aria-hidden="true" />
          <div className="cover-perspective">
            <div className="hinged-cover">
              <Hardcover faceClass="sealed-passport" front={<>
                <Cover name={passport.name} id={passport.id} />
                <button type="button" className="book-cover-trigger" disabled={!!turn || !!spread} onClick={() => turnTo(1)}
                  aria-label="Open Passport booklet" />
              </>} back={<canvas ref={coverPaper} className="inside-cover" aria-hidden="true" />} />
            </div>
          </div>
          <div className="fold-shadow" aria-hidden="true" />
          <canvas ref={canvas} className="paper-fold-canvas" hidden={!turn || turn.hard} aria-hidden="true" />
          {!turn && spread > 0 && <button type="button" className="grab-corner grab-left" data-corner="-1" onClick={() => turnTo(spread - 1)} aria-label="Turn the left page back"><CornerUpRight size={15} /></button>}
          {!turn && spread > 0 && spread < spreads.length && <button type="button" className="grab-corner grab-right" data-corner="1" onClick={() => turnTo(spread + 1)} aria-label="Turn the right page forward"><CornerUpLeft size={15} /></button>}
        </div>
      </TiltSurface>
    </div>
    {previous && following && <div className="sr-only book-accessible-spread"><LeafPage sheet={previous} /><LeafPage sheet={following} /></div>}
    <div className="physical-controls">
      <button className="icon-button" aria-label="Previous Passport spread" disabled={!spread || !!turn} onClick={() => turnTo(spread - 1)}><ArrowLeft size={19} /></button>
      <button className="book-bind-control" onClick={() => turnTo(spread ? 0 : 1)} disabled={!!turn} aria-label={spread ? 'Close Passport' : 'Open booklet'}>
        {spread ? <BookOpen size={18} /> : <Book size={18} />}<span>{spread ? 'Close' : 'Open'}</span></button>
      <p role="status">{current?.label ?? 'Cover'} <span>{pageRange}</span></p>
      <button className="icon-button" aria-label="Next Passport spread" disabled={spread >= spreads.length || !!turn} onClick={() => turnTo(spread + 1)}><ArrowRight size={19} /></button>
    </div>
    {current && <p className="reader-hint">Drag a corner, swipe, or use the arrow keys to turn a page.</p>}
    {previous && following && <section className="book-text-view" aria-label="Read Passport pages">
      <div className="folio-selector" role="group" aria-label="Pages in this spread">
        {([['left', previous], ['right', following]] as const).map(([side, sheet]) => (
          <button key={side} type="button" aria-pressed={readingSide === side} onClick={() => setReadingSide(side)}>
            <span>{pageLabel(sheet.number!)}</span> {sheet.leaf.journey ? 'Document notes' : sheet.leaf.label}
          </button>
        ))}
      </div>
      <LeafPage sheet={readingSide === 'left' ? previous : following} />
    </section>}
  </section>
}
