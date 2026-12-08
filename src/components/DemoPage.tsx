import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Container, Cog, Ship, Cloud, Terminal, Loader2, Lock, Download, ChevronDown, AlertCircle, Play } from 'lucide-react'
import Footer from './Footer'
import Overlays from './Overlays'
import VideoPlayer from './VideoPlayer'
import { RegistrationForm } from './RegistrationModal'
import SignInPanel from './SignInPanel'
import { RegisterButton } from './ui'
import { DEMO, DEMO_CHAPTERS, LINKS } from '../config'
import { clearToken, getStoredToken, verifyAccess } from '../lib/demoApi'

type View =
  | { s: 'checking' }
  | { s: 'locked'; reason: 'none' | 'expired' | 'revoked' | 'invalid' }
  | { s: 'error'; message: string }
  | { s: 'ready'; videoUrl: string; firstName: string }

const icons = { docker: Container, jenkins: Cog, kubernetes: Ship, aws: Cloud }
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

const faqs = [
  ['Is the demo really free?', 'Yes. Registering for the demo is free and no payment is requested to watch it.'],
  ['Is this a live class?', 'No. This demo is a recorded walkthrough. The paid bootcamp is delivered as live, instructor-led online sessions.'],
  ['Does watching the demo enroll me in the bootcamp?', 'No. To join, use the "Pay & Book Your Seat" button on this page or on the website. Your seat is booked only after payment.'],
  ['How are my details used?', 'To give you demo access and to send relevant bootcamp communication. See the Privacy Policy for details and how to request deletion.'],
]

function setMeta(name: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el) }
  el.content = content
}

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-soft bg-white/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4" aria-label="Main">
        <a href="/" className="flex items-center gap-2 font-bold text-navy">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-cyan"><Terminal size={18} /></span>
          <span className="hidden sm:inline">Hackathon to DevOps &amp; Cloud Bootcamp</span>
        </a>
        <div className="flex items-center gap-5 text-sm font-medium">
          <a href="/profile" className="text-muted hover:text-brand">My Profile</a>
          <a href="/" className="inline-flex items-center gap-1 text-muted hover:text-brand"><ArrowLeft size={16} aria-hidden /> Back to website</a>
        </div>
      </nav>
    </header>
  )
}

export default function DemoPage() {
  const [view, setView] = useState<View>({ s: 'checking' })
  const [start, setStart] = useState<number | undefined>()
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [signIn, setSignIn] = useState(false)

  useEffect(() => {
    document.title = 'Free Practical Demo – Hackathon to DevOps & Cloud Engineering Bootcamp'
    setMeta('description', 'Recorded practical demo of Docker, Jenkins CI/CD, Kubernetes and AWS for registered students.')
    setMeta('robots', 'noindex, nofollow') // members-only page: keep it out of search results
  }, [])

  const check = useCallback(async () => {
    const token = getStoredToken()
    if (!token) { setView({ s: 'locked', reason: 'none' }); return }
    setView({ s: 'checking' })
    const r = await verifyAccess(token)
    if (r.ok) { setView({ s: 'ready', videoUrl: r.videoUrl, firstName: r.firstName }); return }
    if (r.code === 'network' || r.code === 'error' || r.code === 'not_configured') { setView({ s: 'error', message: r.message }); return } // never unlock on failure
    clearToken()
    setView({ s: 'locked', reason: r.code })
  }, [])

  useEffect(() => { void check() }, [check])

  return (
    <>
      <Header />
      <main className="min-h-[70vh] bg-gradient-to-b from-soft/70 to-white">
        {view.s === 'checking' && (
          <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center" role="status" aria-live="polite">
            <Loader2 className="animate-spin text-brand" size={36} aria-hidden />
            <p className="mt-4 font-semibold text-navy">Verifying your demo access…</p>
          </div>
        )}

        {view.s === 'error' && (
          <div className="mx-auto max-w-md px-4 py-20 text-center" role="alert">
            <AlertCircle className="mx-auto text-red-700" size={40} aria-hidden />
            <h1 className="mt-4 text-2xl font-extrabold text-navy">We couldn&apos;t verify your access</h1>
            <p className="mt-2 text-muted">{view.message}</p>
            <button type="button" onClick={() => void check()} className="mt-6 rounded-xl bg-brand px-6 py-3 font-semibold text-white hover:bg-navy focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50">Try again</button>
          </div>
        )}

        {view.s === 'locked' && (
          <div className="mx-auto max-w-lg px-4 py-12 md:py-16">
            <div className="rounded-3xl bg-white p-6 shadow-lift sm:p-8">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-soft text-brand"><Lock size={22} aria-hidden /></span>
              <h1 className="mt-4 text-2xl font-extrabold text-navy">Register free to watch the full demo</h1>
              <p className="mt-2 text-sm text-muted">
                {view.reason === 'expired' ? 'Your demo access has expired. Sign in with your email code to continue.'
                  : view.reason === 'none' ? 'The full practical demo is available to registered students. Registration is free and takes a minute.'
                  : 'We could not verify your earlier access. Enter your details to continue.'}
              </p>
              <div className="mt-5">
                {signIn
                  ? <SignInPanel onSignedIn={() => void check()} intro="Enter the email you registered with and we will send you a 6-digit code." />
                  : <RegistrationForm idPrefix="gate" onRegistered={() => void check()} />}
              </div>
              <button type="button" onClick={() => setSignIn(!signIn)} className="mt-4 block w-full text-center text-sm font-semibold text-brand underline">
                {signIn ? 'New here? Register free' : 'Already registered? Sign in with email code'}
              </button>
              <a href="/#demo-preview" className="mt-5 block text-center text-sm font-semibold text-brand underline">Back to the free preview</a>
            </div>
          </div>
        )}

        {view.s === 'ready' && (
          <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
            <p className="inline-block rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand shadow-card">Free recorded demo</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Welcome{view.firstName ? `, ${view.firstName}` : ''}! Here is your full practical demo.
            </h1>
            <p className="mt-3 max-w-2xl text-muted">
              This is a recorded walkthrough, so you can watch it at your own pace. The paid bootcamp itself is live and instructor-led.
            </p>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
              <div>
                <VideoPlayer url={view.videoUrl} startAt={start} title="Full practical DevOps and Cloud demo"
                  emptyMessage="The full demo video is being added. Please check back soon." />
              </div>
              <aside aria-label="Demo chapters" className="rounded-2xl bg-white p-4 shadow-card">
                <h2 className="font-bold text-navy">What you will see</h2>
                <ol className="mt-3 space-y-3">
                  {DEMO_CHAPTERS.map((c, i) => {
                    const Icon = icons[c.key]
                    return (
                      <li key={c.key} className="flex gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-soft text-brand"><Icon size={20} aria-hidden /></span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-navy">{i + 1}. {c.title}</p>
                          <p className="text-xs text-muted">{c.desc}</p>
                          {c.start !== undefined && (
                            <button type="button" onClick={() => setStart(c.start)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand underline">
                              <Play size={12} aria-hidden /> Jump to {mmss(c.start)}
                            </button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </aside>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-card">
                <h2 className="text-lg font-bold text-navy">Bootcamp syllabus</h2>
                <p className="mt-1 text-sm text-muted">The updated 36-day programme overview, from hackathon and MVP development to cloud deployment.</p>
                <a href={DEMO.syllabusUrl} download className="mt-4 inline-flex items-center gap-2 rounded-xl border border-brand/30 px-5 py-2.5 font-semibold text-brand transition hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50">
                  <Download size={18} aria-hidden /> Download 36-day syllabus (PDF)
                </a>
                <a href={DEMO.devopsSyllabusUrl} download className="mt-3 block text-sm font-semibold text-brand underline">Detailed 30-day DevOps module syllabus (PDF)</a>
              </div>
              <div className="rounded-2xl bg-navy p-6 text-white shadow-lift">
                <h2 className="text-lg font-bold">Ready to build this yourself?</h2>
                <p className="mt-1 text-sm text-white/80">
                  The paid bootcamp includes 6 days of Hackathon & Product Development and 30 days of DevOps & Cloud Engineering, taught in live online evening sessions. First batch fee ₹999, limited to 25–30 students.
                </p>
                <RegisterButton label="Register Now" paidLabel="Pay ₹999 & Book Your Seat" variant="light" className="mt-4 w-full sm:w-auto" />
                <p className="mt-3 text-xs text-white/70">Watching the free demo does not enroll you. Your seat is booked only after payment.</p>
              </div>
            </div>

            <section aria-labelledby="demo-faq" className="mx-auto mt-12 max-w-3xl">
              <h2 id="demo-faq" className="mb-4 text-2xl font-extrabold text-navy">Questions about the demo</h2>
              <div className="space-y-3">
                {faqs.map(([q, a], i) => {
                  const isOpen = openFaq === i
                  return (
                    <div key={q} className="rounded-2xl bg-white shadow-card">
                      <h3>
                        <button type="button" className="flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left font-semibold text-navy focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50"
                          aria-expanded={isOpen} aria-controls={`dfaq-${i}`} id={`dfaq-btn-${i}`} onClick={() => setOpenFaq(isOpen ? null : i)}>
                          {q}<ChevronDown className={`shrink-0 transition ${isOpen ? 'rotate-180' : ''}`} size={20} aria-hidden />
                        </button>
                      </h3>
                      {isOpen && <div id={`dfaq-${i}`} role="region" aria-labelledby={`dfaq-btn-${i}`}><p className="px-5 pb-5 text-muted">{a}</p></div>}
                    </div>
                  )
                })}
              </div>
              {LINKS.email && (
                <p className="mt-6 text-center text-sm text-muted">
                  Still have questions? Email <a className="font-semibold text-brand underline" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>.
                </p>
              )}
            </section>
          </div>
        )}
      </main>
      <Footer base="/" />
      <Overlays />
    </>
  )
}
