import { useState } from 'react'
import { ArrowRight, Check, Cloud, Code2, GitBranch, Lightbulb, Play, Rocket, Workflow } from 'lucide-react'
import { RegisterButton } from './ui'

const stats = [['36 Days', '6 + 30 days'], ['Live Online', 'Evening sessions'], ['₹999', 'Introductory fee'], ['Project-Based', 'Idea to deployment']]
const stages = [
  { label: 'Ideate', icon: Lightbulb, title: 'Start with a real problem', subtitle: 'Hackathon & Product Development', tasks: ['Identify a problem', 'Generate and plan an idea', 'Prepare your project pitch'], day: 'Days 1–6', code: ['Problem → Idea', 'Idea → MVP', 'MVP → Pitch'], caption: 'Turn an idea into a working MVP.' },
  { label: 'Build', icon: Code2, title: 'Make your application work', subtitle: 'Application development', tasks: ['Frontend & backend workflow', 'Build a working MVP', 'Store and manage code with Git'], day: 'Days 1–6 and 7–36', code: ['Frontend + Backend', 'Application → GitHub', 'Git → Build'], caption: 'Build and version the same application.' },
  { label: 'Automate', icon: Workflow, title: 'Connect your delivery pipeline', subtitle: 'DevOps & Cloud Engineering', tasks: ['Containerize with Docker', 'Build and test with CI/CD', 'Automate with Jenkins'], day: 'Days 7–36', code: ['Code → Docker', 'Build → Test', 'Test → Deploy'], caption: 'Learn repeatable software delivery.' },
  { label: 'Deploy', icon: Cloud, title: 'Take your project to the cloud', subtitle: 'Cloud deployment & monitoring', tasks: ['Deploy with Kubernetes and AWS', 'Manage infrastructure and configuration', 'Monitor and troubleshoot'], day: 'Days 7–36', code: ['Container → Kubernetes', 'Kubernetes → AWS', 'Monitor → Improve'], caption: 'A working application deployed on the cloud.' },
] as const

function ProjectExplorer() {
  const [active, setActive] = useState(0)
  const s = stages[active]
  const Icon = s.icon
  return (
    <div className="ph-lab">
      <div className="ph-lab-top"><span className="ph-window-dots" aria-hidden><i/><i/><i/></span><span>PROJECT / LEARNING PATH</span><GitBranch size={17} aria-hidden /></div>
      <div className="ph-lab-body">
        <div className="ph-lab-title"><div><span className="ph-mini-label">EXPLORE YOUR JOURNEY</span><h2>One idea. One project.</h2></div><span className="ph-lab-mark"><Rocket size={25} aria-hidden/></span></div>
        <div className="ph-stage-buttons" role="group" aria-label="Explore the project lifecycle">
          {stages.map(({label,icon:StageIcon},i)=><button key={label} type="button" onClick={()=>setActive(i)} aria-pressed={i===active}><StageIcon size={20} aria-hidden/><span>{label}</span></button>)}
        </div>
        <div className="ph-lab-progress" aria-hidden>{stages.map((stage,i)=><span key={stage.label} className={i<=active?'is-filled':''}/>)}</div>
        <div className="ph-stage-detail" aria-live="polite">
          <div className="ph-stage-heading"><span className="ph-stage-symbol"><Icon size={23} aria-hidden/></span><div><span className="ph-mini-label">{s.day}</span><h3>{s.title}</h3></div></div>
          <p className="ph-stage-sub">{s.subtitle}</p>
          <ul>{s.tasks.map(task=><li key={task}><Check size={16} aria-hidden/>{task}</li>)}</ul>
          <div className="ph-code-flow">{s.code.map((line,i)=><div key={line}><span>0{i+1}</span><code>{line}</code></div>)}</div>
          <p className="ph-stage-caption">{s.caption}</p>
        </div>
        <div className="ph-lab-bottom"><span>Interactive course preview · {active+1} of {stages.length}</span><button type="button" onClick={()=>setActive((active+1)%stages.length)}>{active===stages.length-1?'Start again':'Next step'} <ArrowRight size={16} aria-hidden/></button></div>
      </div>
    </div>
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
            <div className="ph-actions"><RegisterButton/><a className="ph-demo-button" href="#demo-preview"><Play size={18} aria-hidden/>Watch Free Practical Demo</a></div>
            <p className="ph-free-note">Free registration · Explore the full demo before paying</p>
            <a href="#curriculum" className="ph-link">Explore Curriculum <ArrowRight size={16} aria-hidden/></a>
          </div>
          <ProjectExplorer/>
        </div>
        <dl className="ph-stats">{stats.map(([a,b],i)=><div key={a}><span className="ph-stat-num" aria-hidden>0{i+1}</span><div><dt>{a}</dt><dd>{b}</dd></div></div>)}</dl>
      </div>
    </section>
  )
}
