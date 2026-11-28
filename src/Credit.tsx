import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Check, ChevronDown, CreditCard, Landmark, RefreshCw, ShieldCheck } from 'lucide-react'
import {
  accountTypes, assessmentBase, authorizeConnection, authorizeFinancialDocument, creditHistory, calculateAssessment, completeRetrieval, countries, dateLabel, failureDetails, financialScenarios,
  invalidatePassport, log, money, originAccounts, originDocuments, points, repaymentExample, repaymentSummary, reviseProfile, totals,
  type Account, type Assessment, type Country, type Failure, type FinancialAuthorization, type FinancialScenario, type Profile,
} from './domain'
import { AssessmentArt, assessmentCues, cinemaEase, DocumentChoices, NumberReveal, SequenceStage, useSequence } from './JourneyMotion'
import { FailureArt, FailureRecovery } from './VerificationInk'
import { useWorkspace } from './store'
import { ActionLink, Field, Notice, PageHeading } from './ui'
import { ConnectionInstrument, SourceIllustration } from './ConnectionInstrument'
import { PassportGeneration } from './PassportPage'
import { JourneyTrack } from './JourneyTrack'

const retrievalSteps = ['Authorization granted', 'Accessing the authorized sample source', 'Locating eligible sample records', 'Retrieving account and repayment history', 'Financial records prepared for review']
const assessmentSteps = ['Receiving the international account records', 'Verifying the longest account history', 'Applying account coverage', 'Resolving the illustrative Canadian equivalent']
const labelOf = (record: Account) => record.label || record.type

function RepaymentStrip({ payments }: { payments: Account['payments'] }) {
  const [period, setPeriod] = useState<number | null>(null)
  if (!payments.length) return <p className="muted">No repayment detail provided.</p>
  return <div className="repayment-chart">
    <ol className="payment-evidence" aria-label="Repayment evidence">
      {payments.map((item, index) => <li key={index} className={item === 'Delayed' ? 'late' : ''}>
        <button type="button" aria-label={`Period ${index + 1}, ${item}`} aria-pressed={period === index}
          onClick={() => setPeriod(index)}><span aria-hidden="true">{item === 'Delayed' ? '!' : '✓'}</span></button>
      </li>)}
    </ol>
    {period !== null && <p className="payment-reading" role="status">Period {period + 1} · {payments[period]}</p>}
  </div>
}

function AccountRow({ record, expanded, toggle }: { record: Account; expanded: boolean; toggle: () => void }) {
  const reduce = useReducedMotion()
  const id = useId()
  const settled = record.settled && record.balance === 0
  const utilization = record.limit && !settled ? Math.round(record.balance / record.limit * 100) : null
  return <article className="account-disclosure" data-expanded={expanded}>
    <h3><button type="button" aria-expanded={expanded} aria-controls={id} className="account-trigger" onClick={toggle}
      onPointerMove={event => {
        if (event.pointerType === 'touch' || reduce) return
        const box = event.currentTarget.getBoundingClientRect()
        event.currentTarget.style.setProperty('--pointer-light', `${(event.clientX - box.left) / box.width * 100}%`)
      }}>
      <span className="account-symbol" aria-hidden="true">{record.type === 'Credit card' ? <CreditCard size={19} /> : <Landmark size={19} />}</span>
      <span className="account-entity"><strong>{record.institution}</strong><small>{labelOf(record)}{record.ending && ` · •••• ${record.ending}`}</small></span>
      <strong className={`account-balance${settled ? ' account-settled' : ''}`}>{settled ? 'Settled in full' : money(record.balance)}</strong><ChevronDown className="account-chevron" size={16} aria-hidden="true" />
    </button></h3>
    <div id={id} aria-hidden={!expanded} inert={!expanded}>
      <AnimatePresence initial={false}>{expanded && <motion.div className="account-measure"
        initial={reduce ? false : { height: 0, opacity: .45 }} animate={{ height: 'auto', opacity: 1 }}
        exit={reduce ? undefined : { height: 0, opacity: 0 }} transition={{ duration: reduce ? 0 : .28, ease: cinemaEase }}>
        <div className="account-detail">
          <dl><div><dt>Account age</dt><dd>{record.months} months</dd></div><div><dt>Origin</dt><dd>{record.country}</dd></div>
            {record.limit !== null && <div><dt>{settled ? 'Historical credit limit' : 'Credit limit'}</dt><dd>{money(record.limit)}</dd></div>}</dl>
          <figure className="account-age-track">
            <figcaption>History on record · {record.months} months</figcaption>
            <div className="utilization-track" aria-hidden="true"><motion.span initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: Math.min(1, record.months / 120) }} transition={{ duration: reduce ? 0 : .48, ease: cinemaEase }} /></div>
          </figure>
          {utilization !== null && <div className="utilization-reading">
            <p><span>Credit utilization</span><strong>{utilization}%</strong></p>
            <div className="utilization-track" role="meter" aria-label="Credit utilization" aria-valuenow={Math.min(100, utilization)}
              aria-valuetext={`${utilization}% of the credit limit`} aria-valuemin={0} aria-valuemax={100}>
              <motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: Math.min(1, utilization / 100) }}
                transition={{ duration: reduce ? 0 : .55, ease: cinemaEase }} />
            </div>
          </div>}
          <RepaymentStrip payments={record.payments} />
        </div>
      </motion.div>}</AnimatePresence>
    </div>
  </article>
}

function Ledger({ records, country, onRefresh }: { records: Account[]; country: Country; onRefresh: () => void }) {
  const [filter, setFilter] = useState('All accounts')
  const [active, setActive] = useState<string | null>(null)
  const filtered = records.filter(row => filter === 'All accounts' || row.type === filter)
  return <section className="credit-ledger" aria-labelledby="ledger-title">
    <header className="ledger-intro">
      <h2 id="ledger-title">Your international ledger</h2>
      <button className="text-link ledger-review" onClick={onRefresh}><RefreshCw size={14} /> Review connection</button>
    </header>
    <div className="ledger-columns">
      <div className="ledger-paper">
        <div className="ledger-toolbar"><Field label="Filter accounts"><select value={filter} onChange={event => setFilter(event.target.value)}>
          {['All accounts', ...accountTypes].map(item => <option key={item}>{item}</option>)}</select></Field>
          <span className="ledger-readonly"><ShieldCheck size={15} aria-hidden="true" /> Read-only records</span></div>
        {filtered.map(record => <AccountRow record={record} key={record.id} expanded={record.id === active}
          toggle={() => setActive(current => current === record.id ? null : record.id)} />)}
        {!filtered.length && <p className="panel-padding muted">There are no accounts in this view.</p>}
      </div>
      <aside className="ledger-provenance">
        <h3>Connected institutions</h3>
        <ul>{[...new Set(records.map(record => record.institution))].map(name => <li key={name}><Landmark size={17} aria-hidden="true" />{name}</li>)}</ul>
        {country === 'India' && <section className="origin-illustration" aria-label="Source illustration">
          <h4>Source illustration</h4>
          <div className="illustrative-origin"><strong>768 <small>/ 900</small></strong><span>Separate home-country example</span></div>
          <h4>Illustrative repayment</h4><p>12 example periods · 1 delayed</p>
          <RepaymentStrip payments={repaymentExample} />
        </section>}
      </aside>
    </div>
  </section>
}

function FinancialOverview({ records }: { records: Account[] }) {
  const summary = totals(records)
  const [historyLabel, historyValue] = creditHistory(summary)
  return <section className="financial-overview" aria-label="Financial overview">
    <dl className="financial-balances">
      <div><dt>Total deposits</dt><dd><NumberReveal value={summary.deposits} currency /></dd></div>
      <div><dt>{historyLabel}</dt><dd>{historyValue}</dd></div>
    </dl>
    <dl className="financial-context">
      <div><dt>Financial accounts</dt><dd>{records.length}</dd></div>
      <div><dt>Longest account history</dt><dd>{summary.months} months</dd></div>
      <div><dt>Recorded repayments</dt><dd>{repaymentSummary(records.flatMap(record => record.payments))}</dd></div>
    </dl>
  </section>
}

export function ScoreFactors({ result }: { result: Assessment }) {
  return <dl className="score-factors">
    <div><dt>Starting value</dt><dd>{assessmentBase}</dd></div>
    <div><dt>Longest account history<small>{result.months} months · 1.05 points per month, capped at 120 months</small></dt><dd>+{points(result.historyPoints)}</dd></div>
    <div><dt>Account coverage<small>{result.count} records · 24 points per record, capped at 5 records</small></dt><dd>+{result.coveragePoints}</dd></div>
  </dl>
}

const connectionSteps = ['Checking your sample financial identity', 'Confirming the requested access', 'Financial identity could not be verified']
const workflow = ['Connect', 'Authorize', 'Retrieve', 'Review', 'Estimate', 'Passport']

function CreditProgress({ stage, issued }: { stage: number; issued: boolean }) {
  return <JourneyTrack label="Financial connection progress" labels={workflow} active={stage}
    completed={workflow.map((_, index) => index < stage || (index === 5 && issued))} />
}

export function Credit() {
  const { workspace, update } = useWorkspace()
  const { profile, financialAuthorization, verification, historyLinked, accounts, assessment } = workspace
  const country = profile!.country
  const reduced = useReducedMotion()
  const [origin, setOrigin] = useState(country)
  const [methodChoice, setMethodChoice] = useState(workspace.originDocument ?? originDocuments[country].find(item => verification?.originDocument === item.title + ' Card' || verification?.originDocument === item.title)?.title ?? originDocuments[country][0]?.title ?? '')
  const [configuring, setConfiguring] = useState(false)
  const [reconnect, setReconnect] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [scenario, setScenario] = useState<FinancialScenario>('match')
  const [failure, setFailure] = useState<Failure | null>(null)
  const [generating, setGenerating] = useState(false)
  const connection = useSequence()
  const { step: retrievalStep, start: startRetrieval } = useSequence()
  const scoring = useSequence()
  const focusLedger = useRef(false)
  const focusResult = useRef(false)
  const scoreHeading = useRef<HTMLHeadingElement>(null)
  const stageHeading = useRef<HTMLHeadingElement>(null)
  const ready = historyLinked && !reconnect && !failure && retrievalStep === null
  const issued = workspace.passport && !workspace.passportStale
  const preview = ready ? calculateAssessment(accounts) : null
  const selected = originDocuments[country].some(item => item.title === methodChoice) ? methodChoice : originDocuments[country][0]?.title ?? ''
  const awaitingRecords = Boolean(financialAuthorization && verification?.verified && !historyLinked && !configuring && !reconnect && !failure)
  const discovered = retrievalStep !== null && retrievalStep >= 2 && !failure
    ? [...new Set(originAccounts(country).map(row => row.institution))] : []
  const stage = ready ? issued || generating || assessment ? 5 : scoring.step !== null ? 4 : 3 :
    retrievalStep !== null || awaitingRecords || failure === 'interrupted' ? 2 : configuring || connection.step !== null ? 1 : 0

  useEffect(() => {
    if (!assessment || !focusResult.current) return
    focusResult.current = false
    scoreHeading.current?.focus({ preventScroll: true })
  }, [assessment])

  useEffect(() => {
    if (!ready || !focusLedger.current) return
    focusLedger.current = false
    const heading = document.querySelector<HTMLElement>('#credit-title h1')
    heading?.focus({ preventScroll: true })
    documentScroll('credit-title')
  }, [ready])

  function confirmOrigin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || !originDocuments[origin].length) return
    if (profile.country !== origin) update(current => current.profile === profile ? reviseProfile(current, { ...profile, country: origin }) : current)
    if (origin !== country) setMethodChoice(originDocuments[origin][0]?.title ?? '')
    setConfiguring(true)
  }

  function verify(attempt: FinancialScenario) {
    if (!authorized || !profile || !selected || connection.step !== null) return
    const problem = authorizeFinancialDocument(profile, attempt === 'interrupted' ? 'match' : attempt, selected)
    setFailure(problem)
    connection.start(problem ? [1000, 1420, 1500] : [1000, 1420], () => {
      if (problem) {
        update(current => current.profile === profile ? log(current, 'Financial verification needs attention', failureDetails[problem].reason) : current)
      } else {
        const grant: { value?: FinancialAuthorization } = {}
        const saved = update(current => {
          const next = authorizeConnection(current, profile, selected)
          if (next !== current) grant.value = next.financialAuthorization
          return next
        })
        if (!saved || !grant.value) return
        setConfiguring(false)
        setAuthorized(false)
        prepareRecords(profile, grant.value, attempt === 'interrupted')
      }
    })
  }

  const prepareRecords = useCallback((holder: Profile, grant: FinancialAuthorization, interrupted = false) => {
    setFailure(interrupted ? 'interrupted' : null)
    startRetrieval(interrupted ? [850, 840, 990, 1280] : [850, 840, 950, 1100, 1000], () => {
      if (interrupted) {
        update(current => current.profile === holder && current.financialAuthorization === grant
          ? log(current, 'Retrieval interrupted', failureDetails.interrupted.reason) : current)
        return
      }
      focusLedger.current = update(current => completeRetrieval(current, holder, grant))
      setReconnect(false)
      setScenario('match')
    })
  }, [startRetrieval, update])

  useEffect(() => {
    if (profile && financialAuthorization && verification?.verified && !historyLinked &&
      !configuring && !reconnect && !failure && connection.step === null && retrievalStep === null) {
      prepareRecords(profile, financialAuthorization)
    }
  }, [profile, financialAuthorization, verification, historyLinked, configuring, reconnect, failure, connection.step, retrievalStep, prepareRecords])

  function assess() {
    if (!preview || !profile || !ready || assessment || scoring.step !== null) return
    focusResult.current = true
    scoring.start(assessmentCues, () => {
      update(current => {
        if (current.profile !== profile || !current.historyLinked || !current.financialAuthorization ||
          !current.verification?.verified || current.accounts !== accounts || current.assessment) return current
        const result = calculateAssessment(current.accounts)
        return result ? log(invalidatePassport({ ...current, assessment: result }), 'Illustrative assessment generated', `${result.score} / 850 · ${result.rating}`) : current
      })
    })
  }

  const verificationFailure = failure && failure !== 'interrupted' ? failure : null
  const verificationStep = connection.step ?? 2
  const verifying = connection.step !== null || Boolean(verificationFailure)
  const interrupted = failure === 'interrupted'
  const activeRetrievalStep = retrievalStep ?? (interrupted ? 3 : 0)
  const showConnection = verifying || retrievalStep !== null || awaitingRecords || interrupted
  useEffect(() => {
    if (!showConnection && !ready) stageHeading.current?.focus({ preventScroll: true })
  }, [configuring, showConnection, ready])

  return <div className={ready ? 'credit-page credit-connected' : 'credit-page'}>
    <div id="credit-title"><PageHeading label={ready ? `Connected records · ${country} · USD` : 'Credit workspace'}
      title={ready ? 'Financial history' : 'Connect your financial history'}
      description={ready ? undefined : 'Authorize a browser-local simulation and bring your sample records into one financial profile.'} /></div>
    <CreditProgress stage={stage} issued={Boolean(issued)} />
    {showConnection ? <SequenceStage label={verifying ? 'Financial identity verification' : 'Financial record retrieval'}
      labels={verifying ? verificationFailure ? [...connectionSteps.slice(0, 2), failureDetails[verificationFailure].title] : connectionSteps.slice(0, 2)
        : interrupted ? [...retrievalSteps.slice(0, 3), failureDetails.interrupted.title] : retrievalSteps}
      step={verifying ? verificationStep : activeRetrievalStep} kind={verifying ? 'verification' : 'retrieval'}
      recovery={verificationFailure && connection.step === null ? <FailureRecovery failure={verificationFailure}
        retry={() => { setScenario('match'); verify('match') }}
        changeMethod={() => { setFailure(null); setScenario('match') }} />
        : interrupted && retrievalStep === null ? <FailureRecovery failure="interrupted"
          retry={() => { if (profile && verification?.verified && financialAuthorization) prepareRecords(profile, financialAuthorization) }} /> : undefined}>
      {verificationFailure && verificationStep === 2 ? <FailureArt failure={verificationFailure}
        entries={verificationFailure === 'mismatch' ? [profile!.name, 'Different sample holder'] : verificationFailure === 'duplicate' ? [selected, selected] : undefined} /> :
        <ConnectionInstrument origin={country} method={verifying ? selected : financialAuthorization?.method ?? selected}
          phase={verifying ? verificationStep : activeRetrievalStep + 2} found={discovered}
          interrupted={interrupted && activeRetrievalStep === 3} />}
    </SequenceStage> :
    !ready ? <div className="connection-layout" data-stage={stage}>
      <div className="connection-console">
        {!configuring ? <form className="form-panel" onSubmit={confirmOrigin}>
          <h2 ref={stageHeading} tabIndex={-1}>Confirm your financial origin</h2>
          <fieldset className="source-choices">
            <legend>Country of financial origin</legend>
            <div>{countries.map(item => <label key={item}>
              <input type="radio" name="financial-origin" value={item} checked={origin === item} onChange={() => setOrigin(item)} />
              <SourceIllustration country={item} />
              <span><strong>{item}</strong><small>{originDocuments[item].length ? 'Sample records' : 'Retrieval unavailable'}</small></span>
              <span className="source-selected" aria-hidden="true">{origin === item && <Check size={12} />}</span>
            </label>)}</div>
          </fieldset>
          {origin === 'Canada' ? <Notice>Canadian record retrieval is unavailable in this prototype. A SIN is never requested.</Notice> :
            <p className="muted">Use the sample financial connection available for {origin}. Your destination is Canada.</p>}
          {origin !== country && !!originDocuments[origin].length && <p className="muted">Confirming this change updates your profile and requires a new financial connection.</p>}
          <div className="actions"><button className="button primary" disabled={!originDocuments[origin].length}>Connect financial history <ArrowRight size={17} /></button>
            {reconnect && <button className="button secondary" type="button" onClick={() => setReconnect(false)}>Back to records</button>}</div>
        </form> : <form className="form-panel" onSubmit={event => { event.preventDefault(); verify(scenario) }}>
          <div><h2 ref={stageHeading} tabIndex={-1}>Verify and authorize</h2>
            <p className="muted">A prepared identity links your profile to sample accounts, balances and repayment records from {country}.</p></div>
          <DocumentChoices legend="Fictional verification method" items={originDocuments[country]} selected={selected} setSelected={setMethodChoice} />
          <p className="form-note">Uses a preconfigured demonstration identity. Document numbers and bank credentials are never requested.</p>
          <label className="consent-field"><input type="checkbox" required checked={authorized} onChange={event => setAuthorized(event.target.checked)} />
            <span><strong>Authorize financial retrieval</strong><small>I allow CreditBridge to use this prepared identity to retrieve synthetic financial records on this device.</small></span></label>
          <details className="simulation-options"><summary>Simulation scenario</summary>
            <Field label="Financial authorization scenario"><select value={scenario} onChange={event => setScenario(event.target.value as FinancialScenario)}>
              {financialScenarios.map(([id, title]) => <option key={id} value={id}>{id === 'match' ? 'Successful connection' : title}</option>)}
            </select></Field>
          </details>
          <div className="actions"><button className="button primary">Verify and authorize <ArrowRight size={17} /></button>
            <button className="text-link" type="button" onClick={() => setConfiguring(false)}>Change origin</button></div>
        </form>}
      </div>
      <ConnectionInstrument origin={configuring || financialAuthorization ? country : origin}
        method={configuring ? selected : financialAuthorization?.method ?? ''} phase={0} />
    </div> : <>
      <div className="credit-quickbar"><p role="status"><Check size={14} /> Financial records connected</p>
        {!assessment && scoring.step === null && <button type="button" className="text-link" onClick={assess}>Estimate score <ArrowRight size={14} /></button>}
        {assessment && <a className="text-link" href="#assessment">View assessment <ArrowRight size={14} /></a>}
      </div>
      <FinancialOverview records={accounts} />
      <Ledger country={country} records={accounts} onRefresh={() => { setReconnect(true); setOrigin(country); documentScroll('credit-title') }} />
      <section className="credit-assessment assessment-chapter" id="assessment" aria-label="Canadian-equivalent assessment">
        {generating ? <PassportGeneration /> :
          scoring.step !== null && preview ? <SequenceStage label="Estimated score calculation" labels={assessmentSteps}
            step={scoring.step} kind="assessment"><AssessmentArt result={preview} records={accounts} step={scoring.step} /></SequenceStage> :
          assessment ? <div className="assessment-edition">
            <div className="score-display">
              <p>Illustrative Canadian equivalent</p>
              <p className="result-score"><NumberReveal value={assessment.score} /><small> / 850</small></p>
              <div className="score-bar" aria-hidden="true"><motion.span initial={reduced ? false : { scaleX: 0 }} animate={{ scaleX: assessment.score / 850 }} transition={{ duration: reduced ? 0 : .65, ease: cinemaEase }} /></div>
            </div>
            <div className="score-editorial">
              <h2 tabIndex={-1} ref={scoreHeading}>{assessment.rating}</h2>
              <p>Built from {assessment.months} months of account history and {assessment.count} connected accounts.</p>
              <p className="muted">Illustrative prototype assessment. Official credit bureaus and lenders use their own methods.</p>
              {issued ? <ActionLink to="/app/passport?open=1">View Credit Passport</ActionLink> :
                <button className="button primary" onClick={() => setGenerating(true)}>Generate Credit Passport <ArrowRight size={17} /></button>}
            </div>
            <details className="assessment-details">
              <summary>How this score was calculated <ChevronDown size={16} aria-hidden="true" /></summary>
              <ScoreFactors result={assessment} />
              <p className="muted">Savings, established credit and repayments are supporting evidence. Calculated {dateLabel(assessment.date)}.</p>
            </details>
          </div> : <div className="assessment-invitation">
            <div><h2>Estimated credit score</h2><p>See how account age and coverage contribute to an illustrative Canadian-equivalent assessment.</p></div>
            <button className="button primary" onClick={assess}>Generate estimated credit score <ArrowRight size={16} /></button>
          </div>}
      </section>
    </>}
  </div>
}

function documentScroll(id: string) {
  document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}