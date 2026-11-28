import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Clock3, Copy, FileWarning, Flag, Unplug, X } from 'lucide-react'
import { failureDetails, type Failure } from './domain'
import { cinemaEase } from './JourneyMotion'
import { FitName } from './FitName'

const icons = { mismatch: X, duplicate: Copy, expired: Clock3, invalid: FileWarning, flagged: Flag, interrupted: Unplug }
const failureLabels = {
  mismatch: ['Holder record', 'Conflicting name'],
  duplicate: ['Prepared document', 'Duplicate record'],
  expired: ['Validity period', 'Expired'],
  invalid: ['Document scan', 'Integrity check failed'],
  flagged: ['Document scan', 'Review flag detected'],
  interrupted: ['Authorization sent', 'Connection interrupted'],
} as const

export function FailureArt({ failure, entries }: { failure: Failure; entries?: readonly [string, string] }) {
  const reduce = useReducedMotion()
  const Icon = icons[failure]
  const labels = failureLabels[failure]
  return <motion.div className="failure-art" data-failure={failure} initial={reduce ? false : { opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .53, ease: cinemaEase }}>
    <div className="failure-sheet"><span>{labels[0]}</span>{entries && <strong><FitName name={entries[0]} /></strong>}<i /><i /></div>
    <svg viewBox="0 0 100 28" aria-hidden="true">
      <motion.path d="M0 14 H38 L45 5 L55 23 L61 14 H100" initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }} transition={{ duration: reduce ? 0 : .78, ease: cinemaEase }} />
    </svg>
    <div className="failure-sheet flagged-sheet"><span>{labels[1]}</span>{entries && <strong><FitName name={entries[1]} /></strong>}<i /><i /></div>
    <motion.span className="failure-stamp" aria-hidden="true" initial={reduce ? false : { opacity: 0, scale: 1.45, rotate: -16 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }} transition={{ duration: reduce ? 0 : .55, delay: reduce ? 0 : .49, ease: cinemaEase }}><Icon size={23} /></motion.span>
  </motion.div>
}

export function FailureRecovery({ failure, retry, changeMethod }: { failure: Failure; retry: () => void; changeMethod?: () => void }) {
  const target = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => { target.current?.focus() }, [])
  const { title, reason, recovery } = failureDetails[failure]
  return <motion.section ref={target} tabIndex={-1} className="failure-recovery" aria-labelledby="failure-result"
    initial={reduce ? false : { opacity: .5, y: 10 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: reduce ? 0 : .35, ease: cinemaEase }}>
    <header role="alert">
      <p className="eyebrow">Simulation paused</p><h2 id="failure-result">{title}</h2><p>{reason}</p>
    </header>
    <p>{recovery}</p>
    <div className="actions"><button type="button" className="button primary" onClick={retry}>Try again <ArrowRight size={16} aria-hidden="true" /></button>
      {changeMethod && <button className="text-link" type="button" onClick={changeMethod}>Change verification details</button>}</div>
  </motion.section>
}