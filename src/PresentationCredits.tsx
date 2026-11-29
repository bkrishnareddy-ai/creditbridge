import { useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useAnimate, useMotionValue, useReducedMotion, type AnimationSequence, type MotionValue } from 'motion/react'
import { CreditsArt } from './CreditsArt'
import './credits.css'

const focus = [.22, .76, .20, 1] as const
const cross = [.42, 0, .30, 1] as const

function closingFilm(time: MotionValue<number>): AnimationSequence {
  return [
    [time, [0, 14], { at: 0, duration: 14, ease: 'linear' }],
    ['.credits-made h1', { y: [25, 0], opacity: [0, 1] }, { at: .32, duration: 1.55, ease: focus }],
    ['.credits-made h1', { y: [0, -47], opacity: [1, 0] }, { at: 8, duration: .87, ease: cross }],
    ['.credits-stage-light', { scale: [1, 1.09], rotate: [-12, 0] }, { at: 0, duration: 5, ease: focus }],
    ['.credits-stage-light', { scale: [1.09, 1.8, 1.11], rotate: [0, 34, 0] },
      { at: 8, duration: 5.58, times: [0, .38, 1], ease: cross }],
    ['.credits-lens', { opacity: [0, .85, 0], scale: [.40, 1.53, 1.73] },
      { at: 8.8, duration: 2.65, times: [0, .34, 1], ease: cross }],
    ['.credits-finale', { opacity: [0, 1], scale: [.95, 1] }, { at: 9.95, duration: 2.75, ease: focus }],
    ...Array.from({ length: 9 }, (_, i) => {
      const word = i < 5 ? 1 : 2
      const glyph = i < 5 ? i + 1 : i - 4
      return [
        `.credits-word:nth-child(${word}) .credits-glyph:nth-child(${glyph}) > span`,
        { y: ['127%', '-5%', '0%'], rotate: [i%2?13:-13, 0, 0] },
        { at: 10.12 + i * .105, duration: 1.82, times: [0, .8, 1], ease: focus },
      ] satisfies AnimationSequence[0]
    }),
  ]
}

export function PresentationCredits({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const reduced = useReducedMotion()
  const time = useMotionValue(reduced ? 5 : 0)
  const [complete, setComplete] = useState(false)

  useLayoutEffect(() => {
    const element = dialog.current!
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element.showModal()
    element.focus({ preventScroll: true })
    return () => {
      if (element.open) element.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    if (reduced) {
      time.jump(5)
      const hold = window.setTimeout(() => {
        time.jump(14)
        setComplete(true)
      }, 3000)
      return () => window.clearTimeout(hold)
    }
    let mounted = true
    const film = animate(closingFilm(time))
    void film.then(() => { if (mounted) setComplete(true) })
    return () => { mounted = false; film.stop() }
  }, [animate, reduced, time])

  return <dialog ref={dialog} className="credits-theatre" tabIndex={-1}
    aria-label="CreditBridge presentation credits" data-complete={complete} data-reduced={Boolean(reduced)}
    onCancel={event => { event.preventDefault(); close() }}>
    <div className="credits-screen" ref={scope}><CreditsArt time={time} /></div>
    <button type="button" className="credits-corner-exit" onClick={close} aria-label="Return to Passport"><X size={18} aria-hidden="true" /></button>
  </dialog>
}
