import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import HeroArt from './HeroArt'
import { HERO_IMAGE } from '../config'
import { Reveal, RegisterButton } from './ui'

const stats = [['36 Days', '6 + 30 days'], ['Live Online', 'Evening sessions'], ['₹999', 'Introductory fee'], ['Project-Based', 'Idea to deployment']]

/** Shows /hero.jpg if you add one to public/ (e.g. an AI-generated image); otherwise the drawn illustration. */
function HeroVisual() {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    const img = new Image()
    img.onload = () => setSrc(HERO_IMAGE)
    img.src = HERO_IMAGE
  }, [])
  if (src) return <img src={src} alt="DevOps and cloud engineering bootcamp" width={800} height={640} decoding="async" className="mx-auto w-full max-w-lg rounded-3xl object-cover shadow-lift" />
  return <div className="mx-auto w-full max-w-lg"><HeroArt /></div>
}

export default function Hero() {
  return (
    <section id="top" className="bg-gradient-to-b from-soft/70 to-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:py-20 lg:grid-cols-2">
        <Reveal>
          <p className="mb-3 inline-block rounded-full bg-soft px-3 py-1 text-sm font-semibold text-brand">College Skill Development Program</p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
            Hackathon to DevOps &amp; Cloud Engineering <span className="text-brand">Bootcamp</span>
          </h1>
          <p className="mt-4 inline-block rounded-lg bg-soft px-3 py-2 font-semibold italic text-navy">From an Idea to a Deployed Product</p>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Ideate, build and pitch a working MVP in six days, then learn to containerize, automate, deploy and monitor it with 30 days of practical DevOps and cloud training.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <RegisterButton />
            <a href="#demo-preview" className="inline-flex items-center justify-center gap-2 rounded-xl bg-soft px-6 py-3 font-semibold text-navy transition hover:bg-brand/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50">
              <Play size={18} aria-hidden /> Watch Free Practical Demo
            </a>
            <a href="#curriculum" className="inline-flex items-center justify-center rounded-xl border border-brand/30 px-6 py-3 font-semibold text-brand transition hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50">Explore Curriculum</a>
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(([a, b]) => (
              <div key={a} className="rounded-2xl bg-white p-3 shadow-card">
                <dt className="font-bold text-navy">{a}</dt><dd className="text-xs text-muted">{b}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={0.1}><HeroVisual /></Reveal>
      </div>
    </section>
  )
}
