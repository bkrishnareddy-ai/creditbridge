import { useState } from 'react'
import { ArrowRight, BookOpen, Download, House, Landmark, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { changeConsent, creditHistory, dateLabel, journey, milestones, reviseProfile, totals, verificationLabel, type Profile } from './domain'
import { cleanProfile, ProfileFields } from './Entry'
import { ConnectionInstrument } from './ConnectionInstrument'
import { JourneyTrack } from './JourneyTrack'
import { FitName } from './FitName'
import { Cover, IdentityPlate, NumberReveal, TiltSurface } from './JourneyMotion'
import { useWorkspace } from './store'
import { ActionLink, Brand, Confirm, Consent, Dialog, Notice, PageHeading, downloadText } from './ui'

const destinations = [
  { href: '/app', title: 'Home', icon: House },
  { href: '/app/credit', title: 'Credit', icon: Landmark },
  { href: '/app/passport', title: 'Passport', icon: BookOpen },
  { href: '/app/profile', title: 'Profile', icon: UserRound },
]

export function WorkspaceLayout() {
  const { active, workspace, storageError } = useWorkspace()
  const { pathname } = useLocation()
  const reduce = useReducedMotion()
  if (!active || !workspace.profile) return <Navigate to="/start" replace />
  const destination = pathname
  return <div className="journey-shell">
    <header className="journey-header">
      <Brand to="/app" />
      <LayoutGroup><nav aria-label="Main workspace navigation">{destinations.map(({ href, title, icon: Icon }) =>
        <Link to={href} key={href} viewTransition={!reduce} aria-current={destination === href ? 'page' : undefined}>
          {destination === href && !reduce && <motion.span aria-hidden="true" className="journey-nav-indicator" layoutId="journey-active-tab"
            transition={{ type: 'spring', stiffness: 330, damping: 36 }} />}
          <Icon size={18} aria-hidden="true" /><span>{title}</span>
        </Link>)}</nav></LayoutGroup>
    </header>
    <main className="journey-main" id="main-content" tabIndex={-1}>
      {storageError && <Notice error>Browser storage is unavailable. Changes may be lost after you reload.</Notice>}
      <div className="journey-outlet"><Outlet /></div>
    </main>
    <footer className="journey-footer"><Link to="/">About CreditBridge</Link><span>Academic prototype · Stored on this device</span></footer>
  </div>
}

export function Home() {
  const { workspace } = useWorkspace()
  const profile = workspace.profile!
  const complete = milestones(workspace)
  const pending = complete.indexOf(false)
  const chapter = pending < 0 ? 5 : pending
  const step = journey[chapter]
  const issued = workspace.passport && !workspace.passportStale ? workspace.passport : null
  const summary = totals(workspace.accounts)
  const [historyLabel, historyValue] = creditHistory(summary)
  const descriptions = [
    '', `Confirm your financial origin and authorize a simulated connection for ${profile.country}.`,
    'Your saved authorization lets Credit prepare your sample records automatically.',
    'Your records are available. Review the ledger before generating your illustrative estimate.',
    'Your assessment is ready. Capture it and your retrieved evidence in a downloadable issue.',
    'Open your issued booklet, download the report, or manage local access.',
  ]
  return <>
    <section className="home-register" aria-labelledby="home-title">
      <div className="home-register-title">
        <p className="eyebrow">{profile.country} <ArrowRight size={13} /> {profile.destination}</p>
        <h1 id="home-title" tabIndex={-1}>Welcome,<FitName name={profile.name} /></h1>
      </div>
      <div className="home-current">
        <p className="eyebrow">{issued ? 'Current issue' : 'Next step'}</p>
        <h2>{step.title}</h2><p>{descriptions[chapter]}</p>
        <ActionLink to={step.href}>{step.action}</ActionLink>
      </div>
      <div className="home-register-art">
        {issued ? <Link to="/app/passport?open=1" className="home-book-link" aria-label="Open issued Passport"><TiltSurface><Cover name={issued.name} id={issued.id} /></TiltSurface></Link> :
          <ConnectionInstrument origin={profile.country} method={workspace.financialAuthorization?.method ?? ''} phase={workspace.historyLinked ? 6 : workspace.financialAuthorization ? 2 : 0} />}
      </div>
    </section>
    <section className="home-progress" aria-labelledby="home-progress-title">
      <h2 id="home-progress-title">Your journey</h2>
      <JourneyTrack label="Your journey progress" labels={journey.slice(1).map(item => item.title)} active={chapter - 1}
        completed={complete.slice(1)} />
    </section>
    {workspace.historyLinked && <section className="home-evidence" aria-labelledby="home-evidence-heading">
      <header><div><p className="eyebrow">Connected evidence · USD</p><h2 id="home-evidence-heading">Financial position</h2></div>
        <Link to="/app/credit#ledger-title" className="text-link">Open ledger <ArrowRight size={15} /></Link></header>
      <dl className="credit-totals">
        <div><dt>Deposits</dt><dd><NumberReveal value={summary.deposits} currency /></dd></div>
        <div><dt>{historyLabel}</dt><dd>{historyValue}</dd></div>
        <div><dt>{workspace.assessment ? 'Illustrative assessment' : 'Connected institutions'}</dt><dd>{workspace.assessment ?
          <><NumberReveal value={workspace.assessment.score} /><small> / 850</small></> : new Set(workspace.accounts.map(row => row.institution)).size}</dd></div>
      </dl>
    </section>}
  </>
}

export function ProfilePage() {
  const { workspace, update, reset, signOut } = useWorkspace()
  const profile = workspace.profile!
  const [editing, setEditing] = useState<Profile | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function save(draft: Profile) {
    const cleaned = cleanProfile(draft)
    if (!cleaned) { setError('Enter a name and a valid arrival year.'); return }
    const next = reviseProfile(workspace, cleaned)
    update(current => reviseProfile(current, cleaned))
    setEditing(null)
    setMessage(next !== workspace ? next.activity[0].detail : 'Profile details saved.')
  }

  return <div className="profile-page">
    <PageHeading label="Your identity and preferences" title="Profile" description="Manage the details and permissions that travel with your CreditBridge journey." />
    {message && <p role="status" className="ledger-feedback">{message}</p>}
    <div className="profile-composition">
      <aside className="profile-identity">
        <IdentityPlate profile={profile} verified={workspace.verification?.verified} />
        <div className="profile-match"><ShieldCheck size={20} />
          <div><strong>{workspace.verification?.verified ? verificationLabel(workspace.verification) : 'Financial connection pending'}</strong>
            {workspace.verification?.verified && <p>{workspace.verification.originDocument && `${workspace.verification.originDocument} · `}{workspace.verification.document} · {dateLabel(workspace.verification.date)} · Simulation</p>}</div>
        </div>
      </aside>
      <section className="profile-sheet">
        <header><h2>Holder details</h2><button className="button secondary" onClick={() => { setEditing(profile); setError('') }}>Edit profile</button></header>
        <dl><div><dt>Name</dt><dd><FitName name={profile.name} /></dd></div><div><dt>Email</dt><dd>{profile.email}</dd></div>
          <div><dt>Country of origin</dt><dd>{profile.country}</dd></div><div><dt>Destination</dt><dd>{profile.destination}</dd></div>
          <div><dt>Arrival year</dt><dd>{profile.arrival}</dd></div></dl>
      </section>
    </div>
    <section className="privacy-sheet">
      <div><p className="eyebrow">On this device</p><h2>Privacy and settings</h2><p className="muted">Manage local sharing and download the information saved in this browser.</p></div>
      <div><Consent checked={workspace.consent} onChange={value => update(current => changeConsent(current, value))} />
        <div className="actions"><button className="button secondary" onClick={() => downloadText('creditbridge-data.json', JSON.stringify(workspace, null, 2), 'application/json')}><Download size={16} /> Export data</button>
          <button className="button secondary" onClick={() => { navigate('/', { replace: true, flushSync: true }); signOut() }}><LogOut size={16} /> Sign out</button></div></div>
    </section>
    <section className="reset-strip"><div><h2>Reset your journey</h2><p className="muted">Clear the profile, records, issued Passport and permissions from this browser.</p></div>
      <button className="button secondary danger-outline" onClick={() => setResetOpen(true)}>Reset data</button></section>
    {editing && <Dialog title="Edit profile" close={() => setEditing(null)}>
      <form className="form-panel" onSubmit={event => { event.preventDefault(); save(editing) }}>
        <ProfileFields profile={editing} onChange={setEditing} />
        {(editing.name.trim().toLowerCase() !== profile.name.toLowerCase() || editing.country !== profile.country) &&
          <Notice>Changing your name or origin requires a new financial authorization and retrieval. Previous Passport contents stay intact.</Notice>}
        {error && <Notice error>{error}</Notice>}
        <button className="button primary">Save profile</button>
      </form>
    </Dialog>}
    {resetOpen && <Confirm title="Reset the local journey?" label="Confirm reset" close={() => setResetOpen(false)}
      onConfirm={() => { navigate('/', { replace: true, flushSync: true }); reset() }}>This clears the CreditBridge journey saved on this device.</Confirm>}
  </div>
}