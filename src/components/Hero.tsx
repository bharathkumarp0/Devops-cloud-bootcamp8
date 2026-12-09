import { ArrowRight, Cloud, Code2, Play, ShoppingBag, CheckCircle2 } from 'lucide-react'
import { RegisterButton } from './ui'

const stats = [['36 Days', '6 + 30 days'], ['Live Online', 'Evening sessions'], ['₹999', 'Introductory fee'], ['Project-Based', 'Idea to deployment']]

/** An original, illustrative project visual. No fabricated student result or live status. */
function ProjectVisual() {
  return (
    <figure className="ph-project-visual">
      <div className="ph-visual-canvas">
        <svg className="ph-visual-decoration" viewBox="0 0 520 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="408" cy="96" r="112" fill="#E3DBFF"/>
          <circle cx="408" cy="96" r="145" fill="none" stroke="#D1C6F7" strokeWidth="1.2"/>
          <circle cx="408" cy="96" r="178" fill="none" stroke="#D1C6F7" strokeWidth="1.2"/>
          <path d="M0 312Q104 250 210 324T520 290V400H0Z" fill="#E9E4FC"/>
          <path d="M30 65h18m-9-9v18M471 318h20m-10-10v20" stroke="#8B79D0" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="68" cy="302" r="5" fill="#B59FEE"/>
          <circle cx="454" cy="203" r="4" fill="#B59FEE"/>
        </svg>
        <div className="ph-visual-topline"><span>BUILD SOMETHING REAL</span><span className="ph-visual-edition">01 / PROJECT</span></div>
        <div className="ph-visual-cloud" aria-hidden="true"><Cloud size={31} strokeWidth={1.7}/></div>
        <div className="ph-laptop" aria-hidden="true">
          <div className="ph-laptop-screen">
            <div className="ph-store">
              <div className="ph-store-nav"><div className="ph-store-logo"><ShoppingBag size={13}/> ShopSphere</div><div className="ph-store-nav-lines"><i/><i/><i/></div></div>
              <div className="ph-store-banner"><div><span>DEMO STORE</span><strong>Everyday<br/>essentials.</strong><i/></div><div className="ph-store-bag"><svg viewBox="0 0 96 100" fill="none"><path d="M22 34h53l8 57H14z" fill="#B8A7ED"/><path d="M35 36V24a13 13 0 0 1 26 0v12" stroke="#6954AD" strokeWidth="4" strokeLinecap="round"/><path d="M45 56h15" stroke="#6954AD" strokeWidth="3" strokeLinecap="round"/></svg></div></div>
              <div className="ph-store-products">
                <div><div className="ph-product-picture peach"><svg viewBox="0 0 64 64" fill="none"><path d="M19 15h26l-3 42H22z" fill="#D99A75"/><path d="M17 13h30v5H17z" fill="#8C583D"/><path d="M22 29h20v15H22z" fill="#FAE1C9"/></svg></div><i/><b/></div>
                <div><div className="ph-product-picture green"><svg viewBox="0 0 64 64" fill="none"><path d="M23 36h20l-4 20H27z" fill="#A3A77C"/><path d="M33 39c-17-4-22-16-19-25 12 2 18 11 19 25ZM33 39c17-7 20-19 17-29-12 5-17 15-17 29Z" fill="#67834D"/></svg></div><i/><b/></div>
                <div><div className="ph-product-picture lilac"><svg viewBox="0 0 64 64" fill="none"><rect x="14" y="10" width="36" height="45" rx="4" fill="#A99AD9"/><path d="M21 12v41M28 22h14M28 28h10" stroke="#7661B6" strokeWidth="2" strokeLinecap="round"/></svg></div><i/><b/></div>
              </div>
            </div>
          </div>
          <div className="ph-laptop-base"><i/></div>
        </div>
        <div className="ph-visual-code"><span className="ph-visual-icon"><Code2 size={21} strokeWidth={1.8}/></span><div><strong>Build your application</strong><small>Hands-on product development</small></div></div>
        <div className="ph-visual-deploy"><span className="ph-visual-icon"><CheckCircle2 size={21} strokeWidth={1.8}/></span><div><strong>Cloud-ready skills</strong><small>Automate and deploy</small></div></div>
      </div>
      <figcaption className="ph-visual-caption"><span><ShoppingBag size={16} aria-hidden/> ShopSphere · Illustrative demo project</span><a href="#demo-preview">See the practical demo <ArrowRight size={15} aria-hidden/></a></figcaption>
    </figure>
  )
}

export default function Hero() {
  return (
    <section id="top" className="ph-hero">
      <div className="ph-container">
        <div className="ph-hero-grid">
          <div className="ph-hero-copy">
            <p className="ph-eyebrow"><span/>College Skill Development Program</p>
            <h1>Hackathon to DevOps &amp; Cloud Engineering <span>Bootcamp<span aria-hidden className="ph-title-dot">.</span></span></h1>
            <p className="ph-tagline">From an Idea to a Deployed Product</p>
            <p className="ph-intro">Ideate, build and pitch a working MVP in six days, then learn to containerize, automate, deploy and monitor it with 30 days of practical DevOps and cloud training.</p>
            <div className="ph-quick-facts"><span><strong>36 days</strong> · Live online evenings</span><span><strong>₹999</strong> · First batch fee</span></div>
            <div className="ph-actions"><RegisterButton/><a className="ph-demo-button" href="#demo-preview"><Play size={18} aria-hidden/>Watch Free Practical Demo</a></div>
            <p className="ph-free-note">Free registration · Explore the full demo before paying</p>
            <a href="#curriculum" className="ph-link">Explore Curriculum <ArrowRight size={16} aria-hidden/></a>
          </div>
          <ProjectVisual/>
        </div>
        <dl className="ph-stats">{stats.map(([a,b],i)=><div key={a}><span className="ph-stat-num" aria-hidden>0{i+1}</span><div><dt>{a}</dt><dd>{b}</dd></div></div>)}</dl>
      </div>
    </section>
  )
}
