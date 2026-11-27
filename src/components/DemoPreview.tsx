import { Container, Cog, Ship, Cloud, Unlock, ArrowRight } from 'lucide-react'
import { Reveal, SectionHeading } from './ui'
import VideoPlayer from './VideoPlayer'
import { openRegistration, useRegistered } from '../lib/registration'
import { DEMO } from '../config'

const topics = [
  [Container, 'Docker', 'Containerize an application.'],
  [Cog, 'Jenkins CI/CD', 'Automate build, test and deploy.'],
  [Ship, 'Kubernetes', 'Deploy on a cluster.'],
  [Cloud, 'AWS', 'EC2 and ECR overview.'],
] as const

export default function DemoPreview() {
  const registered = useRegistered()

  return (
    <section id="demo-preview" className="bg-soft/60 py-16 md:py-24" aria-labelledby="demo-heading">
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center">
          <p className="mb-3 inline-block rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand shadow-card">Free practical demo</p>
        </div>
        <div id="demo-heading"><SectionHeading title="Experience DevOps in Action – Before You Enroll"
          sub="Watch a real practical demonstration of Docker, Jenkins CI/CD, Kubernetes and AWS before deciding to join the bootcamp." /></div>

        <Reveal>
          <div className="grid items-center gap-8 rounded-3xl bg-white p-4 shadow-lift sm:p-6 lg:grid-cols-[3fr_2fr] lg:gap-10 lg:p-8">
            <div>
              <VideoPlayer facade url={DEMO.previewVideoUrl} poster={DEMO.previewPosterUrl || undefined}
                title="Free public preview of the practical DevOps demo" emptyMessage="Preview video coming soon." />
              <p className="mt-3 text-center text-sm text-muted">Public preview. Plays without registration.</p>
            </div>

            <div>
              <h3 className="text-xl font-bold text-navy">What is in the full demo?</h3>
              <p className="mt-2 text-muted">
                A recorded, hands-on walkthrough of the same workflow you build in the bootcamp: take an application from code to a running deployment.
              </p>
              <ul className="mt-5 grid grid-cols-2 gap-3">
                {topics.map(([Icon, name, desc]) => (
                  <li key={name} className="rounded-2xl border border-soft p-3">
                    <Icon className="mb-2 text-brand" size={22} aria-hidden />
                    <p className="text-sm font-bold text-navy">{name}</p>
                    <p className="text-xs text-muted">{desc}</p>
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                {registered ? (
                  <a href="/demo" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3 font-semibold text-white shadow-lift transition hover:bg-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 sm:w-auto">
                    <Unlock size={18} aria-hidden /> Watch the Full Demo <ArrowRight size={16} aria-hidden />
                  </a>
                ) : (
                  <button type="button" onClick={openRegistration}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3 font-semibold text-white shadow-lift transition hover:bg-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 sm:w-auto">
                    <Unlock size={18} aria-hidden /> Register Free &amp; Unlock Full Demo
                  </button>
                )}
                <p className="mt-3 text-sm text-muted">No payment required. Register to access the complete practical demonstration.</p>
                <p className="mt-2 rounded-xl bg-soft px-3 py-2 text-xs text-navy">
                  The full demo is a recording. The paid bootcamp (₹999 first batch) is live and instructor-led.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
