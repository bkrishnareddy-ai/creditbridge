import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, Clipboard, Download, FileText, LockKeyhole, Share2 } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams, useViewTransitionState } from 'react-router-dom'
import { useReducedMotion } from 'motion/react'
import { PassportBook } from './PassportBook'
import {
  changeConsent, dateLabel, issuePassport, log, makeId, normalize, passportText, recipients, revokeActive, shareScopes, shareStatus,
  type Passport, type Share, type ShareScope,
} from './domain'
import { IssuanceArt, PermissionArt, SequenceStage, useSequence } from './JourneyMotion'
import { issuedReport } from './report'
import { FitName } from './FitName'
import { useWorkspace } from './store'
import { ActionLink, Confirm, Consent, Dialog, Field, Notice, PageHeading, downloadText } from './ui'

const issueSteps = ['Assembling your holder information', 'Adding your verified financial identity', 'Typesetting international records',
  'Printing the assessment', 'Binding the paper and cover', 'Closing the bound cover', 'Sealing your Passport']
const shareSteps = ['Preparing the issued Passport', 'Applying the selected scope', 'Recording permission on this device', 'Simulated access recorded']

export function PassportGeneration() {
  const { workspace, update } = useWorkspace()
  const { profile, assessment, verification, accounts, historyLinked, financialAuthorization } = workspace
  const { step, start } = useSequence()
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  const started = useRef(false)
  const [draft, setDraft] = useState<Passport | null>(null)
  const [sealed, setSealed] = useState(false)
  const [error, setError] = useState('')

  function generate() {
    if (!profile || !assessment || !verification?.verified || !accounts.length || !historyLinked || !financialAuthorization ||
      (workspace.passport && !workspace.passportStale)) {
      setError('The financial profile changed. Review Credit before trying again.')
      return
    }
    const passport = issuePassport(profile, verification, assessment, accounts)
    setDraft(passport)
    setSealed(false)
    setError('')
    start([490, 490, 540, 540, 720, 810, 630], () => {
      const saved = update(current => {
        if (current.profile !== profile || current.verification !== verification || current.financialAuthorization !== financialAuthorization ||
          current.assessment !== assessment || current.accounts !== accounts || !current.historyLinked ||
          (current.passport && !current.passportStale)) return current
        const previousIssues = current.passport ? [current.passport, ...(current.previousIssues ?? [])] : current.previousIssues
        return log({ ...current, passport, previousIssues, passportStale: false, shares: revokeActive(current.shares) }, 'Passport issued', passport.id)
      }, true)
      setSealed(true)
      if (!saved) {
        setError('The Passport could not be saved. Your records are still available. Try again when browser storage is available.')
        return
      }
      void navigate('/app/passport?open=1', { viewTransition: !reduced, state: { issuedId: passport.id } })
    })
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    generate()
  }, [])

  return <SequenceStage label="Credit Passport generation" labels={issueSteps} step={sealed ? 6 : step ?? 0} kind="issuance"
    recovery={error ? <><Notice error>{error}</Notice><button className="button primary" onClick={generate}>Try again</button></> : undefined}>
    {draft && profile && <IssuanceArt profile={profile} records={draft.records} assessment={draft.assessment}
      step={sealed ? 6 : step ?? 0} reference={draft.id} />}
  </SequenceStage>
}

type ShareDraft = { recipient: Share['recipient']; scope: ShareScope; days: number }
function ShareEditor({ passport, create, finish }: { passport: Passport; create: (draft: ShareDraft) => string | undefined; finish: () => void }) {
  const [recipient, setRecipient] = useState<string>(recipients[0].id)
  const [scope, setScope] = useState<ShareScope>('summary')
  const [review, setReview] = useState<ShareDraft | null>(null)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(false)
  const reduced = useReducedMotion()
  const sequence = useSequence()
  useEffect(() => {
    if (!receipt) return
    const timeout = setTimeout(finish, reduced ? 100 : 980)
    return () => clearTimeout(timeout)
  }, [finish, receipt, reduced])
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const selected = recipients.find(item => item.id === recipient)
    const target = selected ? { name: selected.name, email: selected.email } :
      { name: String(fields.get('name')).trim(), email: String(fields.get('email')).trim() }
    if (!target.name || !target.email) { setError('Enter a synthetic recipient name and email.'); return }
    setError('')
    setReview({ recipient: target, scope, days: Number(fields.get('duration')) })
  }
  if (review && (sequence.step !== null || receipt)) {
    const step = receipt ? 3 : sequence.step ?? 0
    return <SequenceStage label="Applying sharing permissions" labels={shareSteps} step={step} kind="permission">
      <PermissionArt passport={passport} recipient={review.recipient.name} scope={shareScopes.find(item => item.id === review.scope)?.label ?? ''} step={step} />
    </SequenceStage>
  }
  if (review) return <div className="share-review">
    <p className="eyebrow">Review permission</p><h3><FitName name={review.recipient.name} /></h3>
    <dl><div><dt>Recipient</dt><dd>{review.recipient.email}</dd></div>
      <div><dt>Permission</dt><dd>{shareScopes.find(item => item.id === review.scope)?.label}</dd></div>
      <div><dt>Duration</dt><dd>{review.days} days</dd></div></dl>
    <p className="muted">This creates a local permission entry. No invitation or access is sent.</p>
    {error && <Notice error>{error}</Notice>}
    <div className="actions"><button className="button secondary" onClick={() => { setReview(null); setError('') }}>Back</button>
      <button className="button primary" onClick={() => sequence.start([720, 850, 740], () => {
        const problem = create(review)
        if (problem) setError(problem)
        else setReceipt(true)
      })}>Create access <ArrowRight size={16} /></button></div>
  </div>
  return <form className="form-panel" onSubmit={submit}>
    <fieldset className="recipient-choices"><legend>Recipient</legend>{[...recipients, { id: 'custom', name: 'Enter a recipient', email: '' }].map(item =>
      <label key={item.id}><input type="radio" name="recipient" value={item.id} checked={recipient === item.id} onChange={() => setRecipient(item.id)} />
        <span><strong>{item.name}</strong>{item.email && <small>{item.email}</small>}</span></label>)}</fieldset>
    {recipient === 'custom' && <div className="form-grid">
      <Field label="Recipient name"><input name="name" required maxLength={80} placeholder="Example recipient" autoComplete="off" /></Field>
      <Field label="Recipient email"><input name="email" required type="email" maxLength={120} placeholder="recipient@example.com" autoComplete="off" /></Field>
    </div>}
    <Field label="Sharing permission"><select value={scope} onChange={event => setScope(event.target.value as ShareScope)}>
      {shareScopes.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></Field>
    <p className="muted">{shareScopes.find(item => item.id === scope)?.detail}</p>
    <Field label="Access duration"><select name="duration" defaultValue="30"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select></Field>
    {error && <Notice error>{error}</Notice>}
    <button className="button primary">Review access <ArrowRight size={17} /></button>
  </form>
}

function ScopedReport({ passport, share, download }: { passport: Passport; share: Share; download: () => void }) {
  const report = issuedReport(passport, share.scope)
  return <div className="scoped-report">
    <p className="eyebrow">Local preview · {share.recipient.name}</p>
    <dl>{report.identity.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <section><h3>Illustrative Canadian equivalent</h3><p>{report.score} · {report.rating}</p>
      {report.financial && <dl>{report.factors.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    </section>
    {report.financial && <>
      <section><h3>Financial position · USD</h3>
        <dl>{report.financial.overview.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>
      <section><h3>Retrieved accounts</h3><p>{report.financial.institutions.join(' · ')}</p>
        {report.financial.accounts.map((account, index) => <details key={index}>
          <summary>{account.institution} · {account.name}</summary>
          <p>{account.type} · {account.settled ? 'Settled in full' : account.balance} · {account.months}</p>
          {account.limit && <p>{account.settled ? `Historical credit limit ${account.limit} USD` : `Limit ${account.limit} USD · Utilization ${account.utilization}`}</p>}
          <p>Repayment: {account.repayment}</p>
          {account.observations && <p>{account.observations}</p>}
        </details>)}
        {report.financial.originExample && <p className="muted">{report.financial.originExample}</p>}
      </section>
      <button className="button primary" onClick={download}><Download size={17} /> Download authorized PDF</button>
    </>}
    <p className="muted">Synthetic data. This preview is stored on this device. The assessment is an academic illustration.</p>
  </div>
}

export function PassportPage() {
  const { workspace, update } = useWorkspace()
  const { passport, passportStale, assessment, consent, shares, previousIssues } = workspace
  const [params] = useSearchParams()
  const [archived, setArchived] = useState<Passport | null>(null)
  const coverOpen = useRef(params.get('open') === '1')
  const { state: handoff } = useLocation()
  const translating = useViewTransitionState('/app/passport?open=1')
  const [sharing, setSharing] = useState(false)
  const [revoking, setRevoking] = useState<Share | null>(null)
  const [reportId, setReportId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now)
  const currentWorkspace = useRef(workspace)
  currentWorkspace.current = workspace
  const reportGrant = consent && !passportStale && shares.find(item =>
    item.id === reportId && item.passportId === passport?.id && shareStatus(item, Math.max(now, Date.now())) === 'Active')
  useEffect(() => {
    if (!shares.some(share => !share.revoked)) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [shares])

  async function exportFile(kind: 'pdf' | 'copy', grant?: Share, source = passport) {
    if (!source || busy) return
    setError('')
    setBusy(true)
    try {
      if (kind === 'pdf') {
        const { downloadPassport } = await import('./pdf')
        if (grant) {
          const current = currentWorkspace.current
          if (!current.consent || current.passportStale || current.passport?.id !== source.id || !current.shares.some(item =>
            item.id === grant.id && item.scope === 'full' && shareStatus(item) === 'Active')) return
        }
        downloadPassport(source)
        setFeedback('Passport PDF download started.')
      } else {
        await navigator.clipboard.writeText(passportText(source))
        setFeedback('Passport summary copied.')
      }
    } catch { setError(kind === 'pdf' ? 'The PDF could not be created. Try again or download the text summary.' : 'Copy is unavailable. Use Download text summary.') }
    finally { setBusy(false) }
  }

  function create(draft: ShareDraft) {
    const date = Date.now()
    if (!passport || passportStale || !consent) return 'A current Passport and your consent are required.'
    if (![7, 30, 90].includes(draft.days)) return 'Select an available duration.'
    const share: Share = { id: makeId(), passportId: passport.id, recipient: draft.recipient, scope: draft.scope,
      created: new Date(date).toISOString(), expires: new Date(date + draft.days * 86400000).toISOString(), revoked: null }
    let problem = 'This browser could not save the permission. Try again.'
    const saved = update(current => {
      if (!current.consent || current.passportStale || current.passport?.id !== passport.id) {
        problem = 'A current Passport and your consent are required.'
        return current
      }
      if (current.shares.some(item => item.passportId === passport.id &&
        normalize(item.recipient.email) === normalize(draft.recipient.email) && shareStatus(item, date) === 'Active')) {
        problem = 'This recipient already has an active entry for this issue.'
        return current
      }
      return log({ ...current, shares: [share, ...current.shares] }, 'Local access created', draft.recipient.name)
    }, true)
    if (!saved) return problem
    setNow(date)
    setFeedback('Simulated access was recorded on this device.')
  }

  return <div className="passport-page">
    <PageHeading label="Carry your financial story forward" title="Passport" description="Your portable financial identity, captured at the time of issue." />
    {!passport ? <section className="chapter-empty"><BookOpen size={30} /><h2>{assessment ? 'Ready for issuance' : 'Your Passport is taking shape'}</h2>
      <p className="muted">Connect your financial history and generate an illustrative assessment to create a Passport.</p>
      {assessment ? <ActionLink to="/app/credit#assessment">Generate Credit Passport</ActionLink> : <ActionLink to="/app/credit">Go to Credit</ActionLink>}</section> : <>
      {passportStale && <Notice>This previous issue retains its original records. Create an updated Passport before sharing.</Notice>}
      {feedback && <p className="ledger-feedback" role="status">{feedback}</p>}
      {error && <Notice error>{error}</Notice>}
      <div className="passport-composition">
        <PassportBook key={passport.id} passport={passport} initiallyOpen={coverOpen.current} awaitingHandoff={translating && handoff?.issuedId === passport.id} />
        <aside className="passport-publication">
          <span className="eyebrow">{passportStale ? 'Previous issue' : 'Current issue'}</span><h2><FitName name={passport.name} /></h2>
          <p className="publication-id">{passport.id} · {dateLabel(passport.issued)}</p>
          <p className="muted">A concise booklet, with a detailed financial report available as a PDF.</p>
          <div className="publication-actions">
            <button className="button primary" disabled={busy} onClick={() => exportFile('pdf')}><Download size={17} /> Download PDF</button>
            <div className="publication-links">
              <button className="text-link" disabled={busy} onClick={() => exportFile('copy')}><Clipboard size={15} /> Copy summary</button>
              <button className="text-link" onClick={() => downloadText('creditbridge-passport.txt', passportText(passport))}><FileText size={15} /> Download text summary</button>
            </div>
            {passportStale && <ActionLink to={assessment ? '/app/credit#assessment' : '/app/credit'}>{assessment ? 'Issue new Passport' : 'Refresh assessment'}</ActionLink>}
          </div>
          <p className="form-note">Academic document · Synthetic data.</p>
        </aside>
      </div>
      <section className="permission-panel" id="permissions" aria-labelledby="permissions-title">
        <header><div><p className="eyebrow"><LockKeyhole size={15} /> Your permissions</p><h2 id="permissions-title">Passport access</h2></div>
          <button className="button primary" disabled={!consent || passportStale} onClick={() => setSharing(true)}><Share2 size={17} /> Share Passport</button></header>
        <Consent checked={consent} onChange={value => update(current => changeConsent(current, value))} />
        <p className="muted">Entries are simulated and local to this browser. Recipients receive no email or external access.</p>
        {shares.length ? <ul className="permission-rows">{shares.map(item => {
          const status = shareStatus(item, now)
          return <li key={item.id}><div><strong><FitName name={item.recipient.name} /></strong><small>{item.recipient.email}</small>
            <small>{shareScopes.find(scope => scope.id === item.scope)?.label} · {item.passportId} · Expires {dateLabel(item.expires)}</small></div>
            <span className={`status ${status === 'Active' ? 'status-done' : ''}`}>{status}</span>
            {status === 'Active' && <div className="permission-actions">
              {consent && !passportStale && item.passportId === passport.id && <button className="text-link" onClick={() => setReportId(item.id)}>View report</button>}
              <button className="button secondary" onClick={() => setRevoking(item)}>Revoke</button>
            </div>}</li>
        })}</ul> : <p className="permission-empty">No access entries yet.</p>}
      </section>
    </>}
    {!!previousIssues?.length && <details className="previous-issues">
      <summary>Previous issues <span>{previousIssues.length}</span></summary>
      <ul>{previousIssues.map(issue => <li key={issue.id}>
        <span>{issue.id} · {dateLabel(issue.issued)}</span>
        <button className="text-link" onClick={() => setArchived(issue)}>View {issue.id}</button>
      </li>)}</ul>
    </details>}
    {archived && <Dialog title={`Previous issue · ${archived.id}`} close={() => setArchived(null)}>
      <PassportBook passport={archived} initiallyOpen />
      <div className="actions mt-4">
        <button className="button primary" disabled={busy} onClick={() => exportFile('pdf', undefined, archived)}>Download previous report</button>
        <button className="button secondary" onClick={() => downloadText('creditbridge-passport.txt', passportText(archived))}>Download text summary</button>
      </div>
      {error && <Notice error>{error}</Notice>}
    </Dialog>}
    {sharing && passport && <Dialog title="Share Passport" close={() => setSharing(false)}><ShareEditor passport={passport} create={create} finish={() => setSharing(false)} /></Dialog>}
    {reportId && <Dialog title="Authorized report" close={() => setReportId(null)}>
      {reportGrant && passport ? <ScopedReport passport={passport} share={reportGrant} download={() => {
        if (shareStatus(reportGrant) === 'Active') void exportFile('pdf', reportGrant)
      }} /> : <Notice>This local permission is no longer active.</Notice>}
    </Dialog>}
    {revoking && <Confirm title="Revoke this permission?" label="Revoke access" close={() => setRevoking(null)} onConfirm={() => {
      update(current => log({ ...current, shares: current.shares.map(item => item.id === revoking.id && shareStatus(item) === 'Active'
        ? { ...item, revoked: new Date().toISOString() } : item) }, 'Access revoked', revoking.recipient.name))
      setRevoking(null)
      setFeedback('Local access was revoked.')
    }}>The permission stored on this device will be revoked.</Confirm>}
  </div>
}