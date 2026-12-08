import { ArrowDown, ArrowRight, Check, Code2, Cloud, Lightbulb, Play } from 'lucide-react'
import { RegisterButton } from './ui'

const stats = [['36 Days', '6 + 30 days'], ['Live Online', 'Evening sessions'], ['₹999', 'Introductory fee'], ['Project-Based', 'Idea to deployment']]

function HeroVisual() {
  return (
    <figure className="editorial-journey" aria-label="Two connected bootcamp phases, from idea to cloud deployment">
      <div className="editorial-journey-header">
        <span>THE LEARNING JOURNEY</span><span>01 / 02</span>
      </div>
      <div className="editorial-journey-stage">
        <span className="editorial-stage-icon editorial-stage-icon-warm"><Lightbulb size={23} aria-hidden /></span>
        <div><p className="editorial-kicker">DAYS 1–6</p><h2>Hackathon &amp; Product Development</h2><p>Idea · MVP · Project pitch</p></div>
      </div>
      <div className="editorial-journey-connector"><ArrowDown size={17} aria-hidden /><span>Build on the same project</span></div>
      <div className="editorial-journey-stage">
        <span className="editorial-stage-icon"><Code2 size={23} aria-hidden /></span>
        <div><p className="editorial-kicker">DAYS 7–36</p><h2>DevOps &amp; Cloud Engineering</h2><p>Containerize · Automate · Deploy · Monitor</p></div>
      </div>
      <div className="editorial-journey-outcome">
        <Cloud size={23} aria-hidden />
        <div><strong>Final outcome</strong><p>A working application deployed on the cloud.</p></div>
        <Check size={18} aria-hidden className="ml-auto shrink-0" />
      </div>
    </figure>
  )
}

export default function Hero() {
  return (
    <section id="top" className="editorial-hero">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="editorial-hero-grid">
          <div>
            <p className="editorial-eyebrow"><span aria-hidden />College Skill Development Program</p>
            <h1 className="editorial-hero-title">
              Hackathon to DevOps &amp; Cloud Engineering <span>Bootcamp</span>
            </h1>
            <p className="editorial-tagline">From an Idea to a Deployed Product</p>
            <p className="editorial-hero-description">Ideate, build and pitch a working MVP in six days, then learn to containerize, automate, deploy and monitor it with 30 days of practical DevOps and cloud training.</p>
            <div className="editorial-hero-actions">
              <RegisterButton />
              <a href="#demo-preview" className="editorial-secondary-action"><Play size={17} aria-hidden /> Watch Free Practical Demo</a>
            </div>
            <a href="#curriculum" className="editorial-text-link">Explore Curriculum <ArrowRight size={16} aria-hidden /></a>
          </div>
          <HeroVisual />
        </div>
        <dl className="editorial-stats">
          {stats.map(([a, b]) => (
            <div key={a}><dt>{a}</dt><dd>{b}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  )
}
