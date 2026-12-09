import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, Award, CheckCircle2, CreditCard, Download, FileImage, Loader2, Lock, LogOut, PlayCircle, Terminal, User } from 'lucide-react'
import Footer from './Footer'
import Overlays from './Overlays'
import SignInPanel from './SignInPanel'
import { clearToken, fetchProfile, getStoredToken, type Profile } from '../lib/demoApi'
import { downloadCertificate } from '../lib/certificate'
import { openRegistration } from '../lib/registration'
import { startPayment } from '../lib/payment'

type View =
  | { s: 'checking' }
  | { s: 'locked'; note?: string }
  | { s: 'error'; message: string }
  | { s: 'ready'; p: Profile }

function setMeta(name: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el) }
  el.content = content
}
const dateOnly = (s: string) => {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : s || '—'
}
const phone = (w: string) => (/^\d{10}$/.test(w) ? `+91 ${w.slice(0, 5)} ${w.slice(5)}` : w || '—')
const badge = (tone: 'green' | 'amber' | 'blue' | 'gray') => ({
  green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-800', blue: 'bg-soft text-brand', gray: 'bg-slate-100 text-slate-600',
}[tone]) + ' inline-block rounded-full px-3 py-1 text-xs font-semibold'
const payTone = (s: string) => (s.toLowerCase() === 'paid' ? 'green' : s.toLowerCase() === 'partial' ? 'blue' : 'amber') as 'green' | 'blue' | 'amber'

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between"><dt className="text-sm text-muted">{label}</dt><dd className="break-words font-medium text-navy">{value || '—'}</dd></div>
}
const card = 'rounded-2xl bg-white p-6 shadow-card'

export default function ProfilePage() {
  const [view, setView] = useState<View>({ s: 'checking' })
  const [busy, setBusy] = useState<'pdf' | 'png' | null>(null)
  const [dlError, setDlError] = useState('')

  useEffect(() => {
    document.title = 'My Profile – Hackathon to DevOps & Cloud Engineering Bootcamp'
    setMeta('description', 'Your registration details, payment status and certificate.')
    setMeta('robots', 'noindex, nofollow') // private page: keep it out of search results
  }, [])

  const load = useCallback(async () => {
    const token = getStoredToken()
    if (!token) { setView({ s: 'locked' }); return }
    setView({ s: 'checking' })
    const r = await fetchProfile(token)
    if (r.ok) { setView({ s: 'ready', p: r.profile }); return }
    if (r.code === 'network' || r.code === 'error' || r.code === 'not_configured') { setView({ s: 'error', message: r.message }); return } // never show data on failure
    clearToken()
    setView({ s: 'locked', note: r.message })
  }, [])
  useEffect(() => { void load() }, [load])

  async function download(format: 'pdf' | 'png', p: Profile) {
    setBusy(format); setDlError('')
    try { await downloadCertificate({ name: p.name, certificateId: p.certificate.id, issuedOn: p.certificate.issuedOn }, format) }
    catch { setDlError('We could not create the certificate file. Please try again.') }
    finally { setBusy(null) }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-soft bg-white/90 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4" aria-label="Main">
          <a href="/" className="flex items-center gap-2 font-bold text-navy">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-cyan"><Terminal size={18} /></span>
            <span className="hidden sm:inline">Hackathon to DevOps &amp; Cloud Bootcamp</span>
          </a>
          <div className="flex items-center gap-5 text-sm font-medium">
            <a href="/demo" className="text-muted hover:text-brand">Full demo</a>
            <a href="/" className="inline-flex items-center gap-1 text-muted hover:text-brand"><ArrowLeft size={16} aria-hidden /> Back to website</a>
          </div>
        </nav>
      </header>

      <main className="min-h-[70vh] bg-gradient-to-b from-soft/70 to-white">
        {view.s === 'checking' && (
          <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center" role="status" aria-live="polite">
            <Loader2 className="animate-spin text-brand" size={36} aria-hidden /><p className="mt-4 font-semibold text-navy">Loading your profile…</p>
          </div>
        )}

        {view.s === 'error' && (
          <div className="mx-auto max-w-md px-4 py-20 text-center" role="alert">
            <AlertCircle className="mx-auto text-red-700" size={40} aria-hidden />
            <h1 className="mt-4 text-2xl font-extrabold text-navy">We couldn&apos;t load your profile</h1>
            <p className="mt-2 text-muted">{view.message}</p>
            <button type="button" onClick={() => void load()} className="mt-6 rounded-xl bg-brand px-6 py-3 font-semibold text-white hover:bg-navy focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50">Try again</button>
          </div>
        )}

        {view.s === 'locked' && (
          <div className="mx-auto max-w-lg px-4 py-12 md:py-16">
            <div className="rounded-3xl bg-white p-6 shadow-lift sm:p-8">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-soft text-brand"><Lock size={22} aria-hidden /></span>
              <h1 className="mt-4 text-2xl font-extrabold text-navy">Sign in to see your profile</h1>
              <p className="mt-2 text-sm text-muted">{view.note ?? 'Enter the email you registered with. We will email you a 6-digit code, so there is no password to remember.'}</p>
              <div className="mt-5"><SignInPanel onSignedIn={() => void load()} /></div>
              <p className="mt-6 border-t border-soft pt-4 text-center text-sm text-muted">
                New here? <button type="button" onClick={openRegistration} className="font-semibold text-brand underline">Register free</button>
              </p>
            </div>
          </div>
        )}

        {view.s === 'ready' && (() => {
          const p = view.p, paid = p.payment.status.toLowerCase() === 'paid'
          return (
            <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-navy text-cyan"><User size={26} aria-hidden /></span>
                  <div>
                    <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{p.name}</h1>
                    <p className="text-sm text-muted">Registration ID {p.registrationId} · Registered on {dateOnly(p.registeredOn)}</p>
                  </div>
                </div>
                <button type="button" onClick={() => { clearToken(); setView({ s: 'locked', note: 'You have been signed out.' }) }}
                  className="inline-flex items-center gap-2 rounded-xl border border-brand/30 px-4 py-2 text-sm font-semibold text-brand hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50"><LogOut size={16} aria-hidden /> Sign out</button>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <section className={card} aria-labelledby="p-details">
                  <h2 id="p-details" className="text-lg font-bold text-navy">Your details</h2>
                  <dl className="mt-2 divide-y divide-soft">
                    <Row label="Full name" value={p.name} /><Row label="Email" value={p.email} /><Row label="WhatsApp" value={phone(p.whatsapp)} />
                    <Row label="City" value={p.city} /><Row label="College" value={p.college} /><Row label="Graduation year" value={p.gradYear} />
                  </dl>
                  <p className="mt-3 text-xs text-muted">Something wrong? Contact the instructor to correct or delete your details.</p>
                </section>

                <section className={card} aria-labelledby="p-pay">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id="p-pay" className="text-lg font-bold text-navy">Seat &amp; payment</h2>
                    <span className={badge(payTone(p.payment.status))}>{p.payment.status}</span>
                  </div>
                  <dl className="mt-2 divide-y divide-soft">
                    <Row label="Bootcamp fee" value={`₹${p.payment.feeInr}`} />
                    <Row label="Enrollment" value={p.enrollmentStatus} />
                    {p.payment.amountInr !== null && <Row label="Amount paid" value={`₹${p.payment.amountInr}`} />}
                    {p.payment.paidOn && <Row label="Paid on" value={dateOnly(p.payment.paidOn)} />}
                    {p.payment.reference && <Row label="Payment reference" value={p.payment.reference} />}
                    {paid && p.payment.method && <Row label="Verified by" value={p.payment.method} />}
                  </dl>
                  {paid
                    ? <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="mt-0.5 shrink-0" size={18} aria-hidden /> Payment received. Thank you!</p>
                    : <button type="button" onClick={startPayment} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-white shadow-lift hover:bg-navy focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50">Pay ₹{p.payment.feeInr} &amp; Book Your Seat <CreditCard size={18} aria-hidden /></button>}
                </section>
              </div>

              <section className={`${card} mt-6`} aria-labelledby="p-cert">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="p-cert" className="flex items-center gap-2 text-lg font-bold text-navy"><Award size={20} className="text-brand" aria-hidden /> Certificate</h2>
                  <span className={badge(p.certificate.issued ? 'green' : 'gray')}>{p.certificate.issued ? 'Issued' : 'Not issued yet'}</span>
                </div>
                {p.certificate.issued ? (
                  <div className="mt-3">
                    <p className="text-sm text-muted">Certificate ID <span className="font-semibold text-navy">{p.certificate.id}</span> · Issued on {dateOnly(p.certificate.issuedOn)}</p>
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                      <button type="button" disabled={busy !== null} onClick={() => void download('pdf', p)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3 font-semibold text-white hover:bg-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:opacity-70">
                        {busy === 'pdf' ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <Download size={18} aria-hidden />} Download certificate (PDF)
                      </button>
                      <button type="button" disabled={busy !== null} onClick={() => void download('png', p)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand/30 px-6 py-3 font-semibold text-brand hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:opacity-70">
                        {busy === 'png' ? <Loader2 className="animate-spin" size={18} aria-hidden /> : <FileImage size={18} aria-hidden />} Download as image (PNG)
                      </button>
                    </div>
                    {dlError && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{dlError}</p>}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted">Your certificate will appear here after you complete your bootcamp and the instructor issues it.{p.completion !== 'Not started' ? ` Course progress: ${p.completion}.` : ''}</p>
                )}
              </section>

              <section className={`${card} mt-6 flex flex-wrap items-center justify-between gap-4`}>
                <div><h2 className="text-lg font-bold text-navy">Free recorded demo</h2><p className="text-sm text-muted">Your demo access is active.</p></div>
                <a href="/demo" className="inline-flex items-center gap-2 rounded-xl border border-brand/30 px-5 py-2.5 font-semibold text-brand hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50"><PlayCircle size={18} aria-hidden /> Watch the full demo</a>
              </section>
            </div>
          )
        })()}
      </main>
      <Footer base="/" />
      <Overlays />
    </>
  )
}
