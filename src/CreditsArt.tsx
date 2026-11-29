import { useLayoutEffect, useRef } from 'react'
import type { MotionValue } from 'motion/react'
import { mountPaper, team } from './creditsPaper'

export function CreditsArt({ time }: { time: MotionValue<number> }) {
  const art = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLUListElement>(null)
  const film = useRef<HTMLElement>(null)
  const teamArt = useRef<HTMLDivElement>(null)
  const finaleArt = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const canvas = art.current!
    const names = labels.current!
    const scene = mountPaper(canvas, names)
    if (!scene) names.dataset.fallback = ''
    let lastFrame = -1
    const paint = (elapsed: number, force = false) => {
      const phase = elapsed < 5 ? 'reveal' : elapsed < 8 ? 'team' : elapsed < 10 ? 'transition' : 'finale'
      if (film.current!.dataset.phase !== phase) {
        film.current!.dataset.phase = phase
        teamArt.current!.setAttribute('aria-hidden', String(phase === 'transition' || phase === 'finale'))
        finaleArt.current!.setAttribute('aria-hidden', String(phase !== 'finale'))
      }
      // The three-second portrait hold is a real still, with no GPU work until the cut.
      const frame = elapsed > 5 && elapsed < 8 ? 5 : elapsed
      if (frame === lastFrame && !force) return
      scene?.paint(frame)
      lastFrame = frame
    }
    const resize = () => { scene?.resize(); paint(time.get(), true) }
    resize()
    const watch = new ResizeObserver(resize)
    watch.observe(canvas)
    const stop = time.on('change', elapsed => { if (!document.hidden) paint(elapsed) })
    const show = () => { if (!document.hidden) paint(time.get(), true) }
    document.addEventListener('visibilitychange', show)
    return () => {
      stop()
      watch.disconnect()
      document.removeEventListener('visibilitychange', show)
    }
  }, [time])

  return <section className="credits-film" ref={film} aria-label="CreditBridge closing film">
    <div className="credits-stage-light" aria-hidden="true" />
    <canvas className="credits-paper-stage" ref={art} aria-hidden="true" />
    <div className="credits-lens" aria-hidden="true" />
    <div className="credits-made" ref={teamArt}>
      <h1>Made by</h1>
      <ul className="credits-name-field" ref={labels}>
        {team.map(({ name }) => <li key={name}>{name}</li>)}
      </ul>
    </div>
    <div className="credits-finale" ref={finaleArt}>
      <h2><span className="sr-only">Thank you.</span><span aria-hidden="true" className="credits-finale-lettering">
        {['Thank', 'you.'].map(word => <span className="credits-word" key={word}>
          {Array.from(word, (letter, i) => <span className="credits-glyph" key={i}><span>{letter}</span></span>)}
        </span>)}
      </span></h2>
    </div>
  </section>
}
