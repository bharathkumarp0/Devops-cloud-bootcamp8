import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Terminal, GitBranch, Container, Workflow, Cog, Ship, Cloud, Layers, Wrench, Boxes, Code2, Github, Rocket,
  Video, Hammer, Users, FileText, Briefcase, Check, ChevronDown, Linkedin, User, Lightbulb, ArrowRight, Presentation, Activity } from 'lucide-react'
import { Reveal, RegisterButton, SectionHeading } from './ui'
import { LINKS } from '../config'
import { useRegistered } from '../lib/registration'

const tech = [
  [Terminal, 'Linux', 'Command line, file systems and shell scripting basics.'],
  [GitBranch, 'Git & GitHub', 'Version control and collaboration workflows.'],
  [Container, 'Docker', 'Package apps into portable containers.'],
  [Cog, 'Jenkins', 'Automate builds and deployments with pipelines.'],
  [Workflow, 'CI/CD', 'Ship code changes reliably and repeatedly.'],
  [Github, 'GitHub Actions', 'Workflow automation right inside your repository.'],
  [Ship, 'Kubernetes', 'Run and manage containerized applications.'],
  [Cloud, 'AWS', 'Core cloud services for hosting applications.'],
  [Layers, 'Terraform', 'Define infrastructure as code.'],
  [Wrench, 'Ansible', 'Automate configuration and server setup.'],
  [Activity, 'Monitoring & Troubleshooting', 'Observe application health, inspect logs and diagnose issues.'],
] as const


const hackathonTopics = [
  'Hackathon preparation & participation',
  'Idea generation & problem solving',
  'Frontend, backend & application workflow',
  'Product planning and basic MVP development',
  'Project pitch & presentation',
]
const devopsTopics = [
  'Linux, Git & GitHub',
  'Docker, CI/CD & Jenkins',
  'Kubernetes & AWS cloud',
  'Terraform & Ansible',
  'Application deployment & monitoring',
]
export function Curriculum() {
  const [expanded, setExpanded] = useState<[boolean, boolean]>([true, true])
  const toggle = (index: number) => setExpanded(prev => index === 0 ? [!prev[0], prev[1]] : [prev[0], !prev[1]])
  return (
    <section id="curriculum" className="ph-section ph-container scroll-mt-20 py-12 md:py-16">
      <SectionHeading title="Your 36-Day Learning Journey" sub="Two connected modules. One working project, from idea to cloud deployment." />
      <div className="ph-course-track" aria-label="36 day curriculum: 6 days hackathon, 30 days DevOps"><span>06 days</span><span>30 days</span></div>
      <div className="grid items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
        <Reveal>
          <article className="ph-phase ph-phase-peach h-full p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-700"><Lightbulb size={25} aria-hidden /></span>
              <span className="ph-day-label rounded-full px-3 py-1 text-sm font-bold">Days 1–6</span>
            </div>
            <h3 className="mt-4 text-2xl font-extrabold text-navy">Hackathon &amp; Product Development</h3>
            <p className="mt-2 text-muted">Learn the hackathon process, generate ideas, plan a product and build a basic application (MVP).</p>
            <button type="button" className="ph-disclosure" onClick={()=>toggle(0)} aria-expanded={expanded[0]} aria-controls="hackathon-topics">Explore module topics <ChevronDown size={18} className={expanded[0] ? "rotate-180" : ""} aria-hidden/></button>
            <ul id="hackathon-topics" hidden={!expanded[0]} className="mt-4 space-y-3 text-sm text-ink">
              {hackathonTopics.map(topic => <li key={topic} className="flex items-start gap-2"><Check className="mt-0.5 shrink-0 text-amber-700" size={17} aria-hidden />{topic}</li>)}
            </ul>
            <p className="mt-5 border-t border-amber-200 pt-4 text-sm font-semibold text-amber-900">Outcome: a working MVP and project pitch.</p>
          </article>
        </Reveal>
        <div className="flex items-center justify-center text-brand" aria-hidden="true"><ArrowRight className="rotate-90 md:rotate-0" size={28} /></div>
        <Reveal delay={0.1}>
          <article className="ph-phase ph-phase-lavender h-full p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand"><Workflow size={25} aria-hidden /></span>
              <span className="ph-day-label rounded-full px-3 py-1 text-sm font-bold">Days 7–36</span>
            </div>
            <h3 className="mt-4 text-2xl font-extrabold text-navy">DevOps &amp; Cloud Engineering</h3>
            <p className="mt-2 text-muted">Learn industry-relevant tools and practices to containerize, automate, deploy and monitor your application.</p>
            <button type="button" className="ph-disclosure" onClick={()=>toggle(1)} aria-expanded={expanded[1]} aria-controls="devops-topics">Explore module topics <ChevronDown size={18} className={expanded[1] ? "rotate-180" : ""} aria-hidden/></button>
            <ul id="devops-topics" hidden={!expanded[1]} className="mt-4 space-y-3 text-sm text-ink">
              {devopsTopics.map(topic => <li key={topic} className="flex items-start gap-2"><Check className="mt-0.5 shrink-0 text-brand" size={17} aria-hidden />{topic}</li>)}
            </ul>
            <p className="mt-5 border-t border-brand/20 pt-4 text-sm font-semibold text-navy">Outcome: a working application deployed on the cloud.</p>
          </article>
        </Reveal>
      </div>
      <div className="ph-course-note mt-5 flex flex-col gap-3 rounded-xl px-5 py-4 sm:flex-row sm:items-center">
        <div><p className="font-bold text-navy">36 days · Live online · Evening sessions</p><p className="mt-1 text-sm text-muted">6 days of hackathon and 30 days of DevOps &amp; Cloud.</p></div>
      </div>
    </section>
  )
}

const techGroups = { All: [0,1,2,3,4,5,6,7,8,9,10], Foundations: [0,1], Delivery: [2,3,4,5], Cloud: [6,7,8,9,10] } as const
export function Technologies() {
  const [group, setGroup] = useState<keyof typeof techGroups>("All")
  const visible: readonly number[] = techGroups[group]
  return (
    <section id="technologies" className="ph-section ph-container py-12 md:py-20">
      <SectionHeading title="DevOps & Cloud Technologies" sub="Phase 2: the core tools used in real software delivery teams." />
      <div className="ph-filters" role="group" aria-label="Filter technologies">{(Object.keys(techGroups) as Array<keyof typeof techGroups>).map(key=><button type="button" key={key} aria-pressed={group===key} onClick={()=>setGroup(key)}>{key}</button>)}</div>
      <div className="ph-tech-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tech.map(([Icon, name, desc], i) => visible.includes(i) ? (
          <Reveal key={name} delay={(i % 5) * 0.05}>
            <div className="ph-tool h-full rounded-xl p-5">
              <span className="ph-tool-icon mb-3 grid h-11 w-11 place-items-center rounded-xl"><Icon size={22} /></span>
              <h3 className="font-bold text-navy">{name}</h3>
              <p className="mt-1 text-sm text-muted">{desc}</p>
            </div>
          </Reveal>
        ) : null)}
      </div>
    </section>
  )
}

const steps = [
  [Code2, 'MVP Development', 'Start with the application built during the hackathon module.'],
  [GitBranch, 'GitHub', 'Store code and manage versions.'],
  [Container, 'Docker', 'Containerize the app for consistent runs.'],
  [Workflow, 'Jenkins / GitHub Actions', 'Automate build, test and deploy.'],
  [Ship, 'Kubernetes', 'Understand how containers are deployed and managed.'],
  [Cloud, 'AWS', 'Deploy on cloud infrastructure.'],
] as const

export function Project() {
  return (
    <section id="project" className="ph-section ph-band py-12 md:py-20">
      <div className="ph-container">
        <SectionHeading title="From Idea to a Deployed Product" sub="Build, pitch, containerize, automate and deploy your working application." />
        <ol className="ph-project-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 0.05}>
              <li className="ph-project-step relative h-full rounded-xl bg-white p-5">
                <span className="ph-step-number absolute right-4 top-4 text-xs font-bold">{i + 1}</span>
                <Icon className="mb-3 mt-1 text-brand" size={24} />
                <h3 className="font-bold text-navy">{t}</h3>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <p className="mt-8 text-center text-sm text-muted">Continue the same project across both phases, applying deployment and monitoring practices as you learn.</p>
      </div>
    </section>
  )
}

const benefits = [
  [Video, 'Live Evening Interactive Classes'], [Hammer, 'Hands-on Practical Sessions'],
  [Lightbulb, 'Hackathon Preparation & Problem Solving'], [Presentation, 'Project Pitch & Presentation'],
  [Boxes, 'Real-World Project Implementation'], [Users, 'Individual Doubt-Clearing Support'],
  [FileText, 'Resume & GitHub Profile Guidance'], [Briefcase, 'Interview Preparation & Soft Skills'],
] as const

export function Benefits() {
  return (
    <section id="benefits" className="ph-section ph-container py-12 md:py-20">
      <SectionHeading title="More Than Just Technical Training" />
      <div className="ph-benefits grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map(([Icon, t], i) => (
          <Reveal key={t} delay={(i % 3) * 0.05}>
            <div className="ph-benefit flex h-full flex-col items-start gap-3 rounded-xl p-5">
              <span className="ph-benefit-icon grid h-11 w-11 shrink-0 place-items-center rounded-xl"><Icon size={22} /></span>
              <h3 className="font-semibold text-navy">{t}</h3>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export function Instructor() {
  return (
    <section id="instructor" className="ph-section ph-band py-12 md:py-20">
      <div className="mx-auto grid max-w-4xl items-center gap-8 px-4 md:grid-cols-[220px_1fr]">
        <Reveal>
          {/* Replace this placeholder with <img src="/instructor.jpg" alt="Bharath Kumar P." /> */}
          <div className="ph-instructor-image mx-auto grid aspect-square w-48 place-items-center rounded-2xl text-muted md:w-full" role="img" aria-label="Instructor photo placeholder">
            <User size={64} />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="text-3xl font-extrabold text-navy">Learn Directly from Your Instructor</h2>
          <p className="mt-4 text-xl font-bold text-brand">Bharath Kumar P.</p>
          <p className="text-sm font-medium text-muted">DevOps | Cloud | Backend Trainer</p>
          <p className="mt-4 text-muted">Learn through practical demonstrations, guided implementation and interactive sessions focused on understanding real software development and deployment workflows.</p>
          <div className="mt-5 flex gap-3">
            {LINKS.linkedin && <a aria-label="LinkedIn" className="rounded-lg bg-white p-2 text-brand shadow-card" href={LINKS.linkedin} target="_blank" rel="noopener noreferrer"><Linkedin size={20} /></a>}
            {LINKS.github && <a aria-label="GitHub" className="rounded-lg bg-white p-2 text-brand shadow-card" href={LINKS.github} target="_blank" rel="noopener noreferrer"><Github size={20} /></a>}
          </div>
        </Reveal>
      </div>
    </section>
  )
}

const includes = ['36 Days Training (6 + 30)', 'Hackathon & Product Development', 'Live Evening Classes', 'Hands-on Project', 'Individual Doubt Support', 'Resume Guidance', 'Interview Preparation']

export function Pricing() {
  const registered = useRegistered()
  return (
    <section id="pricing" className="ph-section ph-container py-12 md:py-20">
      <Reveal>
        <div className="ph-pricing mx-auto grid max-w-4xl gap-6 rounded-2xl p-6 md:grid-cols-[1fr_1.25fr] md:gap-8 md:p-8">
          <div className="ph-price-summary">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">First Batch – Introductory Fee</p>
          <p className="mt-2 text-6xl font-extrabold text-navy">₹999</p>
          <p className="mt-4 text-sm font-medium text-navy">Limited batch size: 25–30 students</p>
          </div>
          <div>
          <ul className="mb-5 space-y-3 text-left">
            {includes.map(i => <li key={i} className="flex items-center gap-3 text-ink"><Check className="shrink-0 text-brand" size={18} />{i}</li>)}
          </ul>
          <RegisterButton label="Register to Book Your Seat" paidLabel="Pay ₹999 & Book Your Seat" className="w-full" />
          {!registered && <p className="mt-3 text-xs text-muted">Registration is free. After registering you can pay ₹999 to book your seat.</p>}
          </div>
        </div>
      </Reveal>
    </section>
  )
}

const faqs = [
  ['Who can join?', 'Engineering students, final-year students, fresh graduates and beginners interested in hackathons, product development, DevOps and Cloud.'],
  ['How long is the bootcamp?', '36 days in total: Days 1–6 cover Hackathon & Product Development; Days 7–36 cover DevOps & Cloud Engineering.'],
  ['What happens in the hackathon module?', 'Learn hackathon preparation, identify problems, generate ideas, plan and build a basic working MVP, then pitch your project.'],
  ['Is prior DevOps experience required?', 'No. The course starts from the fundamentals and builds up step by step.'],
  ['Are classes live?', 'Yes. Classes are live, instructor-led online evening sessions, with room for questions and interaction.'],
  ['Will practical projects be included?', 'Yes. You build and present a basic working application in the hackathon module, then containerize, automate, deploy and monitor it during the DevOps module.'],
  ['How can I clear my doubts?', 'Ask during live sessions, and get individual doubt-clearing support.'],
  ['What is the course fee?', 'The first batch introductory fee is ₹999.'],
  ['How do I book my seat?', 'Register on this website first (it is free). After registering, the Register buttons change to "Pay & Book Your Seat", which you use to pay the ₹999 fee and confirm your seat.'],
  ['Does this program guarantee placements?', 'No. This program provides skills, practice and career preparation guidance, but placement or employment is not guaranteed.'],
]

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="ph-section ph-band py-12 md:py-20">
      <div className="mx-auto max-w-3xl px-4">
        <SectionHeading title="Frequently Asked Questions" />
        <div className="space-y-3">
          {faqs.map(([q, a], i) => {
            const isOpen = open === i
            return (
              <div key={q} className="ph-faq-item rounded-xl bg-white">
                <h3>
                  <button className="flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left font-semibold text-navy focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50"
                    aria-expanded={isOpen} aria-controls={`faq-${i}`} id={`faq-btn-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                    {q}<ChevronDown className={`shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} size={20} />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div id={`faq-${i}`} role="region" aria-labelledby={`faq-btn-${i}`}
                      initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }} className="overflow-hidden">
                      <p className="px-5 pb-5 text-muted">{a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { Rocket }
