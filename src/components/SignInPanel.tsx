import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Loader2, Mail, AlertCircle, ArrowLeft } from 'lucide-react'
import { isValidEmail, loginWithCode, requestLoginCode, storeToken } from '../lib/demoApi'

const input = 'mt-1 block w-full rounded-xl border border-soft bg-white px-4 py-3 text-base text-ink shadow-sm focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50'
const button = 'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3 font-semibold text-white transition hover:bg-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:cursor-not-allowed disabled:opacity-70'

/** Sign in with a 6-digit code sent by email. No password and no account to create. */
export default function SignInPanel({ onSignedIn, intro }: { onSignedIn: (firstName: string) => void; intro?: string }) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [wait, setWait] = useState(0)
  const codeRef = useRef<HTMLInputElement>(null)

  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait])
  useEffect(() => { if (step === 'code') codeRef.current?.focus() }, [step])

  async function sendCode(e?: FormEvent) {
    e?.preventDefault()
    if (busy) return
    if (!isValidEmail(email)) { setError('Please enter the valid email address you registered with.'); return }
    setBusy(true); setError('')
    const r = await requestLoginCode(email)
    setBusy(false)
    if (r.ok) { setNote(r.message); setStep('code'); setWait(60); return }
    setError(r.message)
    if (r.code === 'wait') { setStep('code'); setWait(60) }
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!/^\d{6}$/.test(code.trim())) { setError('Enter the 6-digit code from your email.'); return }
    setBusy(true); setError('')
    const r = await loginWithCode(email, code)
    setBusy(false)
    if (r.ok) { storeToken(r.token); onSignedIn(r.firstName); return }
    setError(r.message)
  }

  const err = error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="mt-0.5 shrink-0" size={18} aria-hidden />{error}</p>

  return step === 'email' ? (
    <form onSubmit={sendCode} noValidate aria-busy={busy}>
      {intro && <p className="mb-4 text-sm text-muted">{intro}</p>}
      <label htmlFor="signin-email" className="text-sm font-semibold text-navy">Registered email address</label>
      <input id="signin-email" className={input} type="email" autoComplete="email" inputMode="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setError('') }} />
      {err}
      <button type="submit" disabled={busy} className={`${button} mt-4`}>
        {busy ? <><Loader2 className="animate-spin" size={18} aria-hidden /> Sending code…</> : <><Mail size={18} aria-hidden /> Email me a sign-in code</>}
      </button>
    </form>
  ) : (
    <form onSubmit={verify} noValidate aria-busy={busy}>
      <p className="text-sm text-muted" role="status">{note || 'We sent a 6-digit code to your email.'} Check your spam folder if you do not see it.</p>
      <label htmlFor="signin-code" className="mt-4 block text-sm font-semibold text-navy">6-digit code</label>
      <input id="signin-code" ref={codeRef} className={`${input} text-center text-2xl tracking-[0.5em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setError('') }} />
      {err}
      <button type="submit" disabled={busy} className={`${button} mt-4`}>{busy ? <><Loader2 className="animate-spin" size={18} aria-hidden /> Checking…</> : 'Sign in'}</button>
      <div className="mt-3 flex items-center justify-between text-sm">
        <button type="button" onClick={() => { setStep('email'); setCode(''); setError('') }} className="inline-flex items-center gap-1 text-muted hover:text-brand"><ArrowLeft size={14} aria-hidden /> Change email</button>
        <button type="button" disabled={wait > 0 || busy} onClick={() => void sendCode()} className="font-semibold text-brand underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline">{wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}</button>
      </div>
    </form>
  )
}
