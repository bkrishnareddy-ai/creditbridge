import { useRef, type MouseEvent } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StoryArt, jumpMobileStory } from './StoryArt'
import { useWorkspace } from './store'
import { Brand } from './ui'
import './story.css'

export function Landing() {
  const track = useRef<HTMLDivElement>(null)
  const { active, workspace } = useWorkspace()
  const jump = (event: MouseEvent<HTMLAnchorElement>, chapter: 'opening' | 'crossing') => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !track.current) return
    if (jumpMobileStory(track.current, chapter)) event.preventDefault()
  }
  return <main id="main-content" className="story-page">
    <div className="story-track" ref={track}>
      <header className="story-header">
        <Brand />
        {workspace.profile
          ? <Link className="story-header-link" to={active ? '/app' : '/start'}>Resume workspace <ArrowUpRight size={15} /></Link>
          : <span className="story-header-note">An academic prototype</span>}
      </header>
      <div className="story-frame">
        <div className="story-stage">
          <div className="story-field">
            <div aria-hidden="true">
              <StoryArt track={track} />
              <div className="story-field-caption">Studies in financial portability</div>
            </div>
          </div>
          <button type="button" className="story-play" aria-label="Scroll through the story"><ArrowDown size={17} /></button>
        </div>
        <div className="story-script">
          <section className="story-beat story-opening" id="experience" aria-labelledby="experience-title">
            <div className="story-copy">
              <p className="story-kicker">A new age of financial identity</p>
              <h1 id="experience-title" tabIndex={-1}>Your credit history.<br /> <em>Now without borders.</em></h1>
              <p className="story-description">Everything you've built. Ready for wherever life takes you next.</p>
              <a className="story-scroll" href="#crossing" onClick={event => jump(event, 'crossing')}><ArrowDown size={17} /> Discover what's possible</a>
            </div>
          </section>
          <section className="story-beat story-crossing" id="crossing" aria-labelledby="crossing-title">
            <div className="story-copy">
              <p className="story-kicker">What travels with you</p>
              <h2 id="crossing-title" tabIndex={-1}>You move.<br /> Your history should too.</h2>
              <p className="story-description">A different way to carry everything you've built into everything you're becoming.</p>
              <a className="story-scroll story-passport-link" href="#begin"><ArrowDown size={17} /> Discover your passport</a>
            </div>
          </section>
          <section className="story-beat story-closing" id="begin" aria-labelledby="begin-title">
            <div className="story-copy">
              <p className="story-kicker">Meet your Credit Passport</p>
              <h2 id="begin-title" tabIndex={-1}>Built by you.<br /> Bridged by us.</h2>
              <p className="story-description">Your financial history. One portable identity.</p>
              <Link to="/start" className="story-enter" viewTransition>Get Started <ArrowRight size={19} /></Link>
            </div>
          </section>
        </div>
      </div>
    </div>
    <footer className="story-footer"><Brand /><p>Academic prototype. Records and assessments are simulated.</p>
      <a href="#experience" onClick={event => jump(event, 'opening')}>Back to top <ArrowUpRight size={15} /></a>
    </footer>
  </main>
}
