import { useRef } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StoryArt } from './StoryArt'
import { useWorkspace } from './store'
import { Brand } from './ui'
import './story.css'

export function Landing() {
  const track = useRef<HTMLDivElement>(null)
  const { active, workspace } = useWorkspace()
  return <main id="main-content" className="story-page">
    <div className="story-track" ref={track}>
      <div className="story-stage" aria-hidden="true">
        <div className="story-field">
          <StoryArt track={track} />
          <div className="story-field-caption">Studies in financial portability</div>
        </div>
      </div>
      <header className="story-header">
        <Brand />
        {workspace.profile
          ? <Link className="story-header-link" to={active ? '/app' : '/start'}>Resume workspace <ArrowUpRight size={15} /></Link>
          : <span className="story-header-note">An academic prototype</span>}
      </header>
      <div className="story-script">
        <section className="story-beat story-opening" id="experience" aria-labelledby="experience-title">
          <div className="story-copy">
            <p className="story-kicker">Financial history across borders</p>
            <h1 id="experience-title" tabIndex={-1}>Your financial<br /> past belongs<br /> <em>with you.</em></h1>
            <p className="story-description">Years of earning, saving, and repaying tell a story worth carrying forward.</p>
            <a className="story-scroll" href="#crossing"><ArrowDown size={17} /> Explore the story</a>
          </div>
        </section>
        <section className="story-beat story-crossing" id="crossing" aria-labelledby="crossing-title">
          <div className="story-copy">
            <p className="story-kicker">Crossing borders</p>
            <h2 id="crossing-title" tabIndex={-1}>Moving changes what others can see.</h2>
            <p className="story-description">A landlord or lender in Canada may have limited access to the financial history you built elsewhere.</p>
            <div className="story-mechanism">
              <p><strong>Connect.</strong> Authorize a simulated connection and review sample records.</p>
              <p><strong>Build.</strong> See how those records inform an illustrative assessment.</p>
              <p><strong>Carry.</strong> Put the evidence together in a Credit Passport.</p>
            </div>
          </div>
        </section>
        <section className="story-beat story-closing" id="begin" aria-labelledby="begin-title">
          <div className="story-copy">
            <p className="story-kicker">Credit Passport</p>
            <h2 id="begin-title" tabIndex={-1}>Carry your history forward.</h2>
            <p className="story-description">One profile you can review, download, and share through a local simulation.</p>
            <Link to="/start" className="story-enter" viewTransition>Get Started <ArrowRight size={19} /></Link>
          </div>
        </section>
      </div>
    </div>
    <footer className="story-footer"><Brand /><p>Academic prototype. Records and assessments are simulated.</p>
      <a href="#experience">Back to top <ArrowUpRight size={15} /></a>
    </footer>
  </main>
}