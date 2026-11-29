import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { countries, emptyWorkspace, initialProfile, log, type Country, type Profile } from './domain'
import { AssemblyArt, IdentityPlate, SequenceStage, useSequence } from './JourneyMotion'
import { useWorkspace } from './store'
import { Brand, Field, Notice, PageHeading } from './ui'

const buildSteps = ['Establishing your identity record', 'Personalizing your identity plate', 'Connecting your origin and destination', 'Opening your journey']

export function ProfileFields({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  return <>
    <Field label="Full name"><input name="name" placeholder="Enter your full name" required minLength={2} maxLength={80} value={profile.name} autoComplete="off"
      onChange={event => onChange({ ...profile, name: event.target.value })} /></Field>
    <Field label="Email"><input name="email" placeholder="example@gmail.com" required type="email" maxLength={120} value={profile.email} autoComplete="off" spellCheck={false}
      onChange={event => onChange({ ...profile, email: event.target.value })} /></Field>
    <div className="form-grid">
      <Field label="Country of origin"><select value={profile.country} onChange={event => onChange({ ...profile, country: event.target.value as Country })}>
        {countries.map(country => <option key={country}>{country}</option>)}</select></Field>
      <Field label="Destination"><input value={profile.destination} readOnly /></Field>
    </div>
    <Field label="Arrival year"><input name="arrival" inputMode="numeric" required type="number" min={1950} max={2035} step={1} value={profile.arrival || ''}
      onChange={event => onChange({ ...profile, arrival: Number(event.target.value) })} /></Field>
  </>
}

export function cleanProfile(value: Profile): Profile | null {
  const name = value.name.trim().replace(/\s+/g, ' ')
  const email = value.email.trim()
  if (name.length < 2 || name.length > 80 || !email || !Number.isInteger(value.arrival) || value.arrival < 1950 || value.arrival > 2035) return null
  return { ...value, name, email }
}

export function Entry() {
  const { workspace, register, resume } = useWorkspace()
  const [draft, setDraft] = useState<Profile>({ ...initialProfile })
  const [error, setError] = useState('')
  const entry = useRef<HTMLElement>(null)
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const sequence = useSequence()
  const home = () => navigate('/app', { replace: true, viewTransition: !reduce })

  useEffect(() => {
    const viewport = window.visualViewport
    const compact = matchMedia('(max-width: 680px)')
    if (!viewport) return
    let frame = 0
    const fitFocusedField = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const root = entry.current
        const active = document.activeElement
        if (!root) return
        const inset = document.documentElement.clientHeight - viewport.height
        if (!compact.matches || inset < 120 || viewport.scale !== 1 || !(active instanceof HTMLInputElement) || !root.contains(active)) {
          root.style.removeProperty('--entry-keyboard-gap')
          return
        }
        root.style.setProperty('--entry-keyboard-gap', `${Math.round(inset)}px`)
        // Let the trailing space establish a scroll range before positioning the field.
        frame = requestAnimationFrame(() => {
          if (document.activeElement !== active) return
          const field = active.getBoundingClientRect()
          const card = root.querySelector('.identity-plate')?.getBoundingClientRect()
          const top = viewport.offsetTop + 12
          const bottom = viewport.offsetTop + viewport.height - 16
          if (card && (active.name === 'name' || active.name === 'email') && field.bottom - card.top < bottom - top) {
            if (card.top < top || field.bottom > bottom) window.scrollBy({ top: card.top - top, behavior: 'instant' })
          } else if (field.bottom > bottom || field.top < top) {
            window.scrollBy({ top: field.bottom > bottom ? field.bottom - bottom : field.top - top, behavior: 'instant' })
          }
        })
      })
    }
    viewport.addEventListener('resize', fitFocusedField)
    entry.current?.addEventListener('focusin', fitFocusedField)
    const root = entry.current
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', fitFocusedField)
      root?.removeEventListener('focusin', fitFocusedField)
    }
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const profile = cleanProfile(draft)
    if (!profile) { setError('Enter a name and a valid arrival year.'); return }
    setDraft(profile)
    register(log({ ...emptyWorkspace(), profile }, 'Profile created', `${profile.country} to ${profile.destination}`))
    sequence.start([530, 610, 680, 500], home)
  }

  return <div className="entry-scene">
    <header className="entry-header"><Brand /><span>Profile setup</span></header>
    <main id="main-content" tabIndex={-1} className="entry-interior" ref={entry}>
      {sequence.step !== null ? <><h1 className="sr-only" tabIndex={-1}>Identity assembly</h1>
        <SequenceStage label="Identity assembly" labels={buildSteps} step={sequence.step} kind="assembly">
          <AssemblyArt profile={draft} step={sequence.step} />
        </SequenceStage></> : <div className="entry-composition">
        <div className="entry-art">
          <div className="entry-route"><span>{workspace.profile?.country ?? draft.country}</span><i /><ArrowRight size={17} /><span>Canada</span></div>
          <IdentityPlate profile={workspace.profile ?? draft} verified={workspace.verification?.verified} shared />
        </div>
        <motion.div className="entry-fields" initial={reduce ? false : { clipPath: 'inset(0 0 9% 0)', y: 12 }} animate={{ clipPath: 'inset(0 0 0% 0)', y: 0 }} transition={{ duration: reduce ? 0 : .55 }}>
          <PageHeading label="Begin your journey" title={workspace.profile ? `Welcome back, ${workspace.profile.name.split(' ')[0]}.` : 'Create your profile'} />
          {workspace.profile ? <button className="button primary" onClick={() => { resume(); home() }}>Continue to Home <ArrowRight size={17} /></button> :
            <form className="form-panel editorial-form" onSubmit={submit}>
              <ProfileFields profile={draft} onChange={value => { setDraft(value); setError('') }} />
              {error && <Notice error>{error}</Notice>}
              <button type="submit" className="button primary">Create Profile <ArrowRight size={17} /></button>
            </form>}
        </motion.div>
      </div>}
    </main>
  </div>
}
