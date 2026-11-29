import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { ArrowRight, Check, FileText, Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react'
import { assessmentBase, money, points, type Account, type Assessment, type Passport, type Profile } from './domain'
import { FolioImprint, Mark } from './ui'
import { FitName } from './FitName'
import { Hardcover } from './Hardcover'
import { coverStock } from './coverStock'
import './passport-cover.css'

export const cinemaEase = [.22, 1, .36, 1] as const
export const studioEase = [.34, .08, .23, 1] as const
type Completion = () => void
type Sequence = { timer?: ReturnType<typeof setTimeout>; complete: Completion }

export function useSequence() {
  const reduce = useReducedMotion()
  const [step, setStep] = useState<number | null>(null)
  const run = useRef<Sequence | null>(null)
  useEffect(() => () => { if (run.current) clearTimeout(run.current.timer); run.current = null }, [])

  const start = useCallback((cues: readonly number[], complete: Completion) => {
    if (run.current) return
    const job: Sequence = { complete }
    run.current = job
    setStep(0)
    let next = 0
    const advance = () => {
      if (run.current !== job) return
      next += 1
      if (next >= cues.length) {
        run.current = null
        setStep(null)
        job.complete()
        return
      }
      setStep(next)
      job.timer = setTimeout(advance, reduce ? 100 : cues[next])
    }
    job.timer = setTimeout(advance, reduce ? 100 : cues[0])
  }, [reduce])
  return { step, start }
}

export function NumberReveal({ value, currency = false }: { value: number; currency?: boolean }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(value)
  const previous = useRef(value)
  useEffect(() => {
    if (reduce) { setShown(value); previous.current = value; return }
    if (previous.current === value) return
    const controls = animate(previous.current, value, {
      duration: .52, ease: studioEase,
      onUpdate: latest => { previous.current = latest; setShown(latest) },
    })
    return () => controls.stop()
  }, [reduce, value])
  const format = currency ? money : points
  const displayed = currency && !Number.isInteger(value) ? Math.round(shown * 100) / 100 : Math.round(shown)
  return <><span className="sr-only">{format(value)}</span><span aria-hidden="true">{format(displayed)}</span></>
}

export function TiltSurface({ className = '', children, locked = false }: { className?: string; children: ReactNode; locked?: boolean }) {
  const reduce = useReducedMotion()
  const x = useSpring(0, { stiffness: 175, damping: 24 })
  const y = useSpring(0, { stiffness: 175, damping: 24 })
  const surface = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (locked) { x.jump(x.get()); y.jump(y.get()) }
  }, [locked, x, y])
  function track(event: PointerEvent<HTMLDivElement>) {
    if (locked || reduce || event.pointerType === 'touch' || !surface.current) return
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    x.set((.5 - py) * 10)
    y.set((px - .5) * 12)
    surface.current.style.setProperty('--glint', `${Math.round(px * 100)}%`)
  }
  return <div className={`tilt-perspective ${className}`} onPointerMove={track}
    onPointerLeave={() => { if (!locked) { x.set(0); y.set(0); surface.current?.style.removeProperty('--glint') } }}>
    <motion.div ref={surface} className="tilt-surface" style={reduce ? undefined : { rotateX: x, rotateY: y }}>{children}</motion.div>
  </div>
}

export function IdentityPlate({ profile, verified = false, phase, shared = false }: {
  profile: Profile; verified?: boolean; phase?: number; shared?: boolean
}) {
  const reveal = phase === undefined || phase > 0
  return <div className={`identity-object${shared ? ' identity-shared' : ''}`}>
    <TiltSurface>
      <div className="identity-plate">
        <FolioImprint />
        <div className="plate-head"><span><Mark size={25} /> CreditBridge</span><span>{verified ? 'Verified identity' : 'Personal identity'}</span></div>
        <div className="plate-mid">
          <span className="plate-fingerprint">{verified ? <ShieldCheck /> : <Fingerprint />}</span>
          <div className="plate-name"><span>Holder</span><strong><FitName name={reveal ? profile.name.trim() || 'Name' : 'Preparing identity'} /></strong></div>
          <span className="plate-chip" aria-hidden="true"><i /><i /><i /></span>
        </div>
        <div className="plate-foot"><span>{phase === undefined || phase > 1 ? profile.country : 'Origin'} <ArrowRight size={12} /> {profile.destination}</span><span>{profile.arrival || '—'}</span></div>
      </div>
    </TiltSurface>
  </div>
}

export function DocumentChoices({ items, selected, setSelected, legend = 'Choose a document' }: {
  items: readonly { title: string; detail: string }[]; selected: string; setSelected: (title: string) => void; legend?: string
}) {
  const name = useId()
  return <fieldset className="document-choices">
    <legend>{legend}</legend>
    <div className="document-options">{items.map(item => <label key={item.title} className="document-choice">
      <input type="radio" name={name} value={item.title} checked={selected === item.title} onChange={() => setSelected(item.title)} />
      <span className="document-choice-art" aria-hidden="true"><FileText size={26} /><i /><i /><i /></span>
      <span><strong>{item.title}</strong><small>{item.detail}</small></span>
      <span className="document-select-mark" aria-hidden="true"><Check size={14} /></span>
    </label>)}</div>
  </fieldset>
}

export function SequenceStage({ label, labels, step, kind, children, recovery }: {
  label: string; labels: readonly string[]; step: number
  kind: 'assembly' | 'verification' | 'retrieval' | 'assessment' | 'issuance' | 'permission'; children: ReactNode; recovery?: ReactNode
}) {
  const reduce = useReducedMotion()
  const connection = kind === 'verification' || kind === 'retrieval'
  const stage = useRef<HTMLElement>(null)
  useEffect(() => {
    const target = stage.current
    if (!target) return
    target.focus({ preventScroll: true })
    const bounds = target.getBoundingClientRect()
    if (bounds.top < 80 || bounds.bottom > window.innerHeight - 20) target.scrollIntoView({ block: 'start' })
  }, [])
  return <section ref={stage} tabIndex={-1} className={`sequence-stage sequence-${kind}`} aria-label={label}>
    <header><span><Mark size={23} /> {label}</span></header>
    <div className="sequence-art">{children}</div>
    {recovery ? <div className="sequence-recovery">{recovery}</div> : <div className="sequence-caption">
      <p role="status"><span className="sr-only">Step {step + 1} of {labels.length}. {labels[step]}</span>{reduce ? <span aria-hidden="true">{labels[step]}</span> :
        <AnimatePresence initial={false} mode="wait">
          <motion.span key={step} className="sequence-line" initial={{ y: '102%', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            aria-hidden="true" exit={{ y: '-100%', opacity: 0, transition: { duration: connection ? .07 : .13, ease: studioEase } }}
            transition={{ duration: connection ? .14 : .22, ease: studioEase }}>{labels[step]}</motion.span>
        </AnimatePresence>}</p>
      <div className="sequence-ticks" aria-hidden="true">{labels.map((item, index) => <i key={item} className={index <= step ? 'lit' : ''} />)}</div>
    </div>}
  </section>
}

export function AssemblyArt({ profile, step }: { profile: Profile; step: number }) {
  const reduce = useReducedMotion()
  return <div className="assembly-art">
    <div className="assembly-guides" aria-hidden="true"><i /><i /><i /></div>
    <motion.div initial={reduce ? false : { rotateX: 24, scale: .76, y: 30 }}
      animate={{ rotateX: step > 1 ? 0 : 12, scale: step > 1 ? 1 : .88, y: step > 1 ? 0 : 9 }}
      transition={{ duration: reduce ? 0 : .64, ease: studioEase }}><IdentityPlate profile={profile} phase={step} /></motion.div>
  </div>
}

export const assessmentCues = [1040, 1320, 1530, 1260] as const

export function AssessmentArt({ result, records, step }: { result: Assessment; records: Account[]; step: number }) {
  const reduce = useReducedMotion()
  const segments = [assessmentBase, result.historyPoints, result.coveragePoints]
  const counter = useMotionValue(Math.min(assessmentBase, result.score))
  const displayed = useTransform(counter, value => String(Math.round(value)))
  const scale = useTransform(counter, value => value / 850)
  useEffect(() => {
    if (reduce) { counter.set(result.score); return }
    const clock = animate(counter, result.score, {
      duration: assessmentCues.slice(0, 3).reduce((sum, cue) => sum + cue, 0) / 1000,
      ease: [.46, .04, .39, 1],
    })
    return () => clock.stop()
  }, [counter, reduce, result.score])
  return <div className="evaluation-art evaluation-trace" data-factor-step={step}>
    <div className="evaluation-intake">
      <p>Connected evidence</p>
      {records.slice(0, 5).map((record, index) => <motion.div key={record.id}
        initial={reduce ? false : { opacity: .25, x: -26 }} animate={{ opacity: step > 1 ? .85 : 1, x: 0 }}
        transition={{ duration: reduce ? 0 : .42, delay: reduce ? 0 : index * .063, ease: cinemaEase }}>
        <FileText size={15} aria-hidden="true" /> <span>{record.institution}</span> <b>{record.months} mo.</b>
      </motion.div>)}
    </div>
    <svg className="evaluation-path" viewBox="0 0 90 130" fill="none" aria-hidden="true">
      <motion.path d="M3 15 H25 Q41 15 43 44 T70 65 H87 M3 65 H87 M3 115 H25 Q41 115 43 87 T70 65"
        initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: step === 0 ? .3 : 1 }}
        transition={{ duration: reduce ? 0 : .72, ease: cinemaEase }} />
      <circle cx="73" cy="65" r="4" />
    </svg>
    <div className="factor-strata" aria-hidden="true">{segments.map((value, i) => <div key={i} className="factor-band">
      <span>{['Starting value', 'Account age', 'Account coverage'][i]} {i <= step && <b>{i ? '+' : ''}{points(value)}</b>}</span>
      <motion.i initial={reduce ? false : { x: -24, scaleX: .1 }} animate={{ x: 0, scaleX: i <= step ? 1 : .13 }}
        transition={{ duration: reduce ? 0 : .52, ease: cinemaEase }} style={{ '--factor-length': `${31 + value / assessmentBase * 69}%` } as CSSProperties} />
    </div>)}</div>
    <div className="evaluation-value">
      <small>{step === 3 ? 'Credit estimate' : 'Calculating your estimate'}</small>
      <motion.strong className="assessment-count" data-resolved={step === 3} aria-hidden="true">{displayed}</motion.strong>
      {step === 3 && <span className="sr-only" role="status">Estimated score {result.score} out of 850</span>}
      <div className="evaluation-gauge" aria-hidden="true"><motion.span style={{ scaleX: scale }} /><i /></div>
    </div>
  </div>
}

export const Cover = memo(function Cover({ name, id }: { name: string; id?: string }) {
  const surface = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = surface.current!
    const stock = coverStock()
    canvas.width = stock.width
    canvas.height = stock.height
    canvas.getContext('2d')?.drawImage(stock, 0, 0)
  }, [])

  return <div className="book-cover-art edition-cover">
    <canvas className="edition-material" ref={surface} aria-hidden="true" />
    <span className="book-brand"><Mark size={25} /> CreditBridge</span>
    <span className="edition-title">Credit<br />Passport</span>
    <FitName name={name} className="book-holder" />
    {id && <span className="book-edition">{id}</span>}
  </div>
})

export function IssuanceArt({ profile, records, assessment, step, reference }: {
  profile: Profile; records: Account[]; assessment: Assessment; step: number; reference: string
}) {
  const reduce = useReducedMotion()
  return <div className="press-art" aria-hidden="true" data-press-phase={step}>
    <div className="press-body" data-bound={step >= 4}>
      <div className="press-rear-board" />
      <div className="press-spine" />
      <PressSheets name={profile.name} country={profile.country} total={records.length} score={assessment.score} step={Math.min(step, 4)} />
      <div className="press-cover"><div className="press-hinge" data-closed={step >= 5}>
        <Hardcover faceClass="press-face" front={<>
          <Cover name={profile.name} id={reference} /><span className="press-light" data-light={step === 6} />
        </>} back={<div className="press-lining" />} />
      </div></div>
    </div>
    {step >= 6 && <motion.div className="press-seal" initial={reduce ? false : { scale: 1.35, opacity: .1 }}
      animate={{ scale: 1, opacity: 1 }} transition={{ duration: reduce ? 0 : .31 }}><ShieldCheck size={29} /> Sealed</motion.div>}
  </div>
}

const PressSheets = memo(function PressSheets({ name, country, total, score, step }: {
  name: string; country: string; total: number; score: number; step: number
}) {
  const reduce = useReducedMotion()
  const papers = [
    { title: 'Holder record', line: name },
    { title: 'Financial identity', line: 'Verification complete' },
    { title: 'International ledger', line: `${total} records from ${country}` },
    { title: 'Assessment', line: `${score} / 850` },
  ]
  return <>
    <svg className="press-coordinate" viewBox="0 0 420 330">
      <motion.path d="M16 165H404M210 10V320M39 35H381V295H39ZM78 258 332 60M86 66l250 192"
        initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: step < 4 ? .45 + step * .15 : 1 }}
        transition={{ duration: reduce ? 0 : .55, ease: cinemaEase }} />
    </svg>
    {papers.map((paper, layer) => <motion.div key={paper.title} className="press-sheet" initial={reduce ? false : { x: -66 - layer * 9, y: 34 + layer * 13, rotateX: 54, rotateZ: -16, opacity: .32 }}
      animate={{ x: step >= 4 ? 0 : step >= layer ? (layer - 2) * 23 : -95 + layer * 17,
        y: step >= 4 ? 0 : step >= layer ? (layer - 1) * 12 : -38 + layer * 26,
        z: step >= 4 ? -2 + layer * 1.15 : 0,
        rotateX: step >= layer ? step >= 4 ? 0 : 27 : 57, rotateZ: step >= 4 ? 0 : step >= layer ? -16 + layer * 10 : -14,
        opacity: step >= layer ? 1 : .28 }}
      transition={{ duration: reduce ? 0 : .48, ease: studioEase }}>
      <FileText size={21} /><span>{paper.title}</span><strong>{layer === 0 ? <FitName name={paper.line} /> : paper.line}</strong><i /><i /><i />
    </motion.div>)}
  </>
})

export function PermissionArt({ passport, recipient, scope, step }: { passport: Passport; recipient: string; scope: string; step: number }) {
  const reduced = useReducedMotion()
  const travel = { duration: reduced ? 0 : .7, ease: studioEase }
  return <div className="permission-art permission-copy-scene" data-share-phase={step} aria-hidden="true">
    <motion.div className="permission-book" initial={false}
      animate={{ rotate: step > 0 ? -9 : -4, x: step > 0 ? -7 : 0 }} transition={travel}>
      <Cover name={passport.name} />
    </motion.div>
    <svg className="permission-route" viewBox="0 0 240 120" preserveAspectRatio="none">
      <path d="M2 71C65 71 71 23 125 35S177 87 238 52" fill="none" stroke="#bb9290" strokeDasharray="2 5" />
      <motion.path d="M2 71C65 71 71 23 125 35S177 87 238 52" fill="none" stroke="#8d3750" strokeWidth="2"
        initial={false} animate={{ pathLength: [0, .22, .84, 1][step] }} transition={travel} />
    </svg>
    <div className="permission-transit">
      <motion.div className="permission-copy" initial={reduced ? false : { opacity: 0, y: 4, rotate: -10 }}
        animate={{ opacity: step > 0 ? 1 : 0, x: step > 1 ? '130%' : step ? '45%' : 0,
          y: step > 1 ? -7 : -20, rotate: step > 1 ? 4 : -11, scale: step === 3 ? .92 : 1 }}
        transition={travel}><Mark size={24} /><i /><i /><i /></motion.div>
    </div>
    <motion.div className="permission-recipient" initial={false} animate={{ y: step === 3 ? -3 : 0 }} transition={travel}>
      <span className="permission-stamp">{step === 3 ? <Check size={19} /> : <LockKeyhole size={17} />}</span>
      <strong><FitName name={recipient} /></strong><small>{scope}</small>
    </motion.div>
  </div>
}
