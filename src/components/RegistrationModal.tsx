import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react'
import { X, Loader2, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react'
import { registerForDemo, storeToken, validateRegistration, type FieldErrors, type FieldName, type RegistrationValues } from '../lib/demoApi'

const empty: RegistrationValues = { name: '', email: '', whatsapp: '', city: '', college: '', gradYear: '', consent: false, website: '' }
const input = 'mt-1 block w-full rounded-xl border bg-white px-4 py-3 text-base text-ink shadow-sm focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50'
const ORDER: FieldName[] = ['name', 'email', 'whatsapp', 'city', 'college', 'gradYear', 'consent']

type FormProps = {
  idPrefix: string
  /** If set, the browser is sent here shortly after the server confirms the registration. */
  redirectTo?: string
  onRegistered?: (r: { token: string; firstName: string }) => void
  onBusyChange?: (busy: boolean) => void
  autoFocus?: boolean
  intro?: string
}

export function RegistrationForm({ idPrefix, redirectTo, onRegistered, onBusyChange, autoFocus = false, intro }: FormProps) {
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [errorCode, setErrorCode] = useState('')
  const lock = useRef(false) // blocks accidental double submits even before React re-renders
  const refs: Record<FieldName, RefObject<HTMLInputElement | HTMLSelectElement>> = {
    name: useRef(null), email: useRef(null), whatsapp: useRef(null), city: useRef(null), college: useRef(null), gradYear: useRef(null), consent: useRef(null),
  }
  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: 11 }, (_, i) => String(thisYear - 5 + i))

  useEffect(() => {
    if (status !== 'done' || !redirectTo) return
    const t = setTimeout(() => window.location.assign(redirectTo), 900)
    return () => clearTimeout(t)
  }, [status, redirectTo])

  const set = <K extends keyof RegistrationValues>(k: K, v: RegistrationValues[K]) => {
    setValues((p) => ({ ...p, [k]: v }))
    if (k in errors) setErrors((p) => ({ ...p, [k]: undefined }))
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    if (lock.current) return
    const found = validateRegistration(values)
    setErrors(found)
    const firstBad = ORDER.find((k) => found[k])
    if (firstBad) { refs[firstBad].current?.focus(); return }

    lock.current = true; onBusyChange?.(true); setStatus('submitting'); setMessage(''); setErrorCode('')
    const result = await registerForDemo(values)
    if (result.ok) {
      storeToken(result.token)
      setStatus('done'); onBusyChange?.(false)
      onRegistered?.({ token: result.token, firstName: result.firstName })
      return // stay locked: the registration is saved
    }
    setMessage(result.message); setErrorCode(result.code); setStatus('error'); lock.current = false; onBusyChange?.(false)
  }

  if (status === 'done') {
    return (
      <div role="status" className="py-6 text-center">
        <CheckCircle2 className="mx-auto text-brand" size={44} aria-hidden />
        <h3 className="mt-3 text-xl font-bold text-navy">Registration saved!</h3>
        <p className="mt-2 text-muted">Your free demo access is unlocked. You can see your details any time on your profile page.{redirectTo ? ' Opening your demo…' : ''}</p>
        {redirectTo && <a href={redirectTo} className="mt-4 inline-block font-semibold text-brand underline">Go to the full demo now</a>}
      </div>
    )
  }

  const busy = status === 'submitting'
  const err = (k: FieldName) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': errors[k] ? `${idPrefix}-${k}-err` : undefined })
  const fieldError = (k: FieldName) => errors[k] && <p id={`${idPrefix}-${k}-err`} className="mt-1 text-sm font-medium text-red-700">{errors[k]}</p>
  const border = (k: FieldName) => (errors[k] ? 'border-red-500' : 'border-soft')
  const label = (k: FieldName, text: string) => <label htmlFor={`${idPrefix}-${k}`} className="text-sm font-semibold text-navy">{text} <span className="text-red-700" aria-hidden>*</span></label>

  return (
    <form onSubmit={submit} noValidate aria-busy={busy}>
      {intro && <p className="mb-4 text-sm text-muted">{intro}</p>}
      <p className="mb-3 text-xs text-muted">All fields are required.</p>
      <div className="space-y-4">
        <div>
          {label('name', 'Full name')}
          <input id={`${idPrefix}-name`} ref={refs.name as RefObject<HTMLInputElement>} className={`${input} ${border('name')}`} type="text" autoComplete="name" required maxLength={100}
            placeholder="First name and last name" autoFocus={autoFocus} value={values.name} onChange={(e) => set('name', e.target.value)} {...err('name')} />
          {fieldError('name')}
        </div>
        <div>
          {label('email', 'Email address')}
          <input id={`${idPrefix}-email`} ref={refs.email as RefObject<HTMLInputElement>} className={`${input} ${border('email')}`} type="email" autoComplete="email" required maxLength={254}
            placeholder="name@example.com" value={values.email} onChange={(e) => set('email', e.target.value)} {...err('email')} />
          {fieldError('email')}
        </div>
        <div>
          {label('whatsapp', 'WhatsApp number')}
          <input id={`${idPrefix}-whatsapp`} ref={refs.whatsapp as RefObject<HTMLInputElement>} className={`${input} ${border('whatsapp')}`} type="tel" inputMode="tel" autoComplete="tel" required maxLength={20}
            placeholder="10-digit mobile number" value={values.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} {...err('whatsapp')} />
          {fieldError('whatsapp')}
        </div>
        <div>
          {label('city', 'City')}
          <input id={`${idPrefix}-city`} ref={refs.city as RefObject<HTMLInputElement>} className={`${input} ${border('city')}`} type="text" autoComplete="address-level2" required maxLength={60}
            value={values.city} onChange={(e) => set('city', e.target.value)} {...err('city')} />
          {fieldError('city')}
        </div>
        <div>
          {label('college', 'College name')}
          <input id={`${idPrefix}-college`} ref={refs.college as RefObject<HTMLInputElement>} className={`${input} ${border('college')}`} type="text" autoComplete="organization" required maxLength={120}
            value={values.college} onChange={(e) => set('college', e.target.value)} {...err('college')} />
          {fieldError('college')}
        </div>
        <div>
          {label('gradYear', 'Graduation (pass-out) year')}
          <select id={`${idPrefix}-gradYear`} ref={refs.gradYear as RefObject<HTMLSelectElement>} required className={`${input} ${border('gradYear')}`}
            value={values.gradYear} onChange={(e) => set('gradYear', e.target.value)} {...err('gradYear')}>
            <option value="">Select year</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          {fieldError('gradYear')}
        </div>

        {/* Honeypot: hidden from people and assistive tech, bots tend to fill it in. */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
          <label>Website<input tabIndex={-1} autoComplete="off" name="website" value={values.website} onChange={(e) => set('website', e.target.value)} /></label>
        </div>

        <div>
          <div className="flex items-start gap-3">
            <input id={`${idPrefix}-consent`} ref={refs.consent as RefObject<HTMLInputElement>} type="checkbox" required checked={values.consent}
              onChange={(e) => set('consent', e.target.checked)} className="mt-1 h-5 w-5 shrink-0 rounded border-soft accent-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50" {...err('consent')} />
            <label htmlFor={`${idPrefix}-consent`} className="text-sm text-ink">
              I agree that my submitted details will be used to provide demo access and to send relevant bootcamp communication.{' '}
              Read the <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand underline">Privacy Policy</a>.
            </label>
          </div>
          {fieldError('consent')}
        </div>
      </div>

      {status === 'error' && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 shrink-0" size={18} aria-hidden />
          <p>
            {message}{' '}
            {errorCode === 'already_registered'
              ? <a href="/profile" className="font-semibold underline">Sign in to your profile</a>
              : 'Your demo is not unlocked yet.'}
          </p>
        </div>
      )}

      <button type="submit" disabled={busy}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-6 py-3 font-semibold text-white transition hover:bg-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:cursor-not-allowed disabled:opacity-70">
        {busy ? <><Loader2 className="animate-spin" size={18} aria-hidden /> Saving your registration…</> : status === 'error' ? 'Try Again' : 'Register Free & Unlock Full Demo'}
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
        <ShieldCheck size={14} aria-hidden /> Free. No payment required. Already registered? <a href="/profile" className="font-semibold text-brand underline">Sign in</a>
      </p>
    </form>
  )
}

export function RegistrationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  busyRef.current = busy

  useEffect(() => {
    if (!open) return
    const returnTo = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) { closeRef.current(); return }
      if (e.key !== 'Tab' || !dialog.current) return
      const items = Array.from(dialog.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([tabindex="-1"]), select, textarea, [tabindex]:not([tabindex="-1"])'))
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; returnTo?.focus() }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/60 sm:items-center sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busyRef.current) onClose() }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-lift sm:rounded-3xl sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="inline-block rounded-full bg-soft px-3 py-1 text-xs font-semibold text-brand">Free · No payment required</p>
            <h2 id={titleId} className="mt-2 text-2xl font-extrabold text-navy">Unlock the full practical demo</h2>
          </div>
          <button type="button" onClick={() => !busy && onClose()} disabled={busy} aria-label="Close registration form"
            className="rounded-lg p-2 text-muted hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:opacity-50"><X size={20} /></button>
        </div>
        <RegistrationForm idPrefix="modal" redirectTo="/demo" autoFocus onBusyChange={setBusy}
          intro="The free demo is a recorded DevOps walkthrough. The 36-day paid bootcamp includes a six-day hackathon module and 30 days of live, instructor-led DevOps and cloud training." />
      </div>
    </div>
  )
}
