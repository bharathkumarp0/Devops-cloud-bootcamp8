import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react'
import SignInPanel from './SignInPanel'
import { checkPayment, clearToken, createPaymentOrder, getStoredToken, verifyPayment, type PaymentState } from '../lib/demoApi'

type RzpResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }
type RzpOptions = {
  key: string; amount: number; currency: string; order_id: string; name: string; description: string
  prefill: { name: string; email: string; contact: string }; theme: { color: string }
  handler: (r: RzpResponse) => void; modal: { ondismiss: () => void; confirm_close?: boolean }
}
declare global { interface Window { Razorpay?: new (o: RzpOptions) => { open(): void; on(ev: string, cb: (r: unknown) => void): void } } }

let loader: Promise<void> | null = null
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  loader ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.async = true
    s.onload = () => resolve(); s.onerror = () => { loader = null; reject(new Error('load')) }
    document.head.appendChild(s)
  })
  return loader
}

type View = { s: 'loading' } | { s: 'signin'; note?: string } | { s: 'error'; message: string } | { s: 'ready' }

/** Pay with Razorpay Checkout (UPI, cards, netbanking, wallets). The seat is confirmed only after the server verifies the payment. */
export default function PaymentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [view, setView] = useState<View>({ s: 'loading' })
  const [pay, setPay] = useState<PaymentState | null>(null)
  const [busy, setBusy] = useState<'' | 'order' | 'confirm' | 'check'>('')
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'test' | 'live' | ''>('')
  const closeRef = useRef(onClose); closeRef.current = onClose
  const lock = useRef(false)

  const load = useCallback(async () => {
    const token = getStoredToken()
    if (!token) { setView({ s: 'signin' }); return }
    setView({ s: 'loading' })
    const r = await checkPayment(token)
    if (r.ok) { setPay(r.payment); setView({ s: 'ready' }); return }
    if (r.code === 'invalid' || r.code === 'expired') { clearToken(); setView({ s: 'signin', note: 'Your session has ended. Please sign in again to pay.' }); return }
    setView({ s: 'error', message: r.message })
  }, [])
  useEffect(() => { if (open) { setError(''); void load() } }, [open, load])
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape' && !lock.current) closeRef.current() }
    document.addEventListener('keydown', on)
    return () => { document.removeEventListener('keydown', on); document.body.style.overflow = prev }
  }, [open])

  async function confirm(token: string, r: RzpResponse) {
    setBusy('confirm'); setError('')
    const v = await verifyPayment(token, { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature })
    lock.current = false; setBusy('')
    if (v.ok) { setPay(v.payment); if (v.payment.status.toLowerCase() === 'paid') window.dispatchEvent(new Event('bootcamp:payment-updated')); return }
    setError(v.message)
  }

  async function start() {
    if (lock.current) return
    const token = getStoredToken(); if (!token) { setView({ s: 'signin' }); return }
    lock.current = true; setBusy('order'); setError('')
    const o = await createPaymentOrder(token)
    if (!o.ok) {
      lock.current = false; setBusy('')
      if (o.code === 'invalid' || o.code === 'expired') { clearToken(); setView({ s: 'signin', note: 'Your session has ended. Please sign in again to pay.' }); return }
      if (o.code === 'already_paid') { void load(); return }
      setError(o.message); return
    }
    setMode(o.order.mode)
    try { await loadCheckout() } catch { lock.current = false; setBusy(''); setError('Could not load the secure payment window. Check your connection and try again.'); return }
    const Rzp = window.Razorpay
    if (!Rzp) { lock.current = false; setBusy(''); setError('The payment window is not available. Please try again.'); return }
    const rz = new Rzp({
      key: o.order.keyId, amount: o.order.amount, currency: o.order.currency, order_id: o.order.orderId,
      name: 'Hackathon to DevOps & Cloud Bootcamp', description: '36-day live bootcamp (6 + 30 days)', prefill: o.order.prefill, theme: { color: '#1769C2' },
      handler: (resp) => { void confirm(token, resp) },
      modal: { ondismiss: () => { if (!lock.current || busy !== 'confirm') { lock.current = false; setBusy('') } }, confirm_close: true },
    })
    rz.on('payment.failed', () => { setError('The payment did not go through. You have not been charged. Please try again.') })
    setBusy('')
    rz.open()
  }

  async function refresh() {
    const token = getStoredToken(); if (!token || busy) return
    setBusy('check'); setError('')
    const r = await checkPayment(token); setBusy('')
    if (r.ok) { setPay(r.payment); if (r.payment.status.toLowerCase() === 'paid') window.dispatchEvent(new Event('bootcamp:payment-updated')) } else setError(r.message)
  }

  if (!open) return null
  const paid = (pay?.status ?? '').toLowerCase() === 'paid'
  const fee = pay?.feeInr ?? 999

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/60 sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !lock.current) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="pay-title" className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-xs font-semibold text-brand"><ShieldCheck size={14} aria-hidden /> Secure payment by Razorpay</p>
            <h2 id="pay-title" className="mt-2 text-2xl font-extrabold text-navy">Pay &amp; book your seat</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-muted hover:bg-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50"><X size={20} /></button>
        </div>

        {view.s === 'loading' && <div className="py-14 text-center text-brand" role="status"><Loader2 className="mx-auto animate-spin" size={32} aria-label="Loading" /></div>}

        {view.s === 'error' && (
          <div className="py-8 text-center" role="alert"><AlertCircle className="mx-auto text-red-700" size={36} aria-hidden /><p className="mt-3 text-muted">{view.message}</p>
            <button type="button" onClick={() => void load()} className="mt-4 rounded-xl bg-brand px-5 py-2.5 font-semibold text-white hover:bg-navy">Try again</button></div>
        )}

        {view.s === 'signin' && (
          <div className="mt-4"><p className="mb-4 text-sm text-muted">{view.note ?? 'Sign in with the email you registered with to pay.'}</p><SignInPanel onSignedIn={() => void load()} /></div>
        )}

        {view.s === 'ready' && paid && (
          <div className="py-8 text-center" role="status">
            <CheckCircle2 className="mx-auto text-emerald-600" size={52} aria-hidden />
            <h3 className="mt-3 text-xl font-bold text-navy">Payment confirmed. Your seat is booked!</h3>
            <p className="mt-2 text-sm text-muted">Your payment details are on your profile page.</p>
            <a href="/profile" className="mt-5 inline-block rounded-xl bg-navy px-6 py-3 font-semibold text-white hover:bg-brand">Go to my profile</a>
          </div>
        )}

        {view.s === 'ready' && !paid && (
          <div className="mt-4">
            <div className="rounded-2xl bg-soft p-4 text-center"><p className="text-sm text-muted">Bootcamp fee</p><p className="text-4xl font-extrabold text-navy">₹{fee}</p>
              <p className="mt-1 text-xs text-muted">36-day live online bootcamp · 6 + 30 days</p></div>
            {mode === 'test' && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-center text-xs font-semibold text-amber-800">TEST MODE: no real money is charged.</p>}
            {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />{error}</p>}
            <button type="button" onClick={() => void start()} disabled={busy !== ''}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-lg font-semibold text-white shadow-lift transition hover:bg-navy focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:cursor-not-allowed disabled:opacity-70">
              {busy === 'order' ? <><Loader2 className="animate-spin" size={18} aria-hidden /> Opening secure payment…</> : busy === 'confirm' ? <><Loader2 className="animate-spin" size={18} aria-hidden /> Confirming your payment…</> : <><Lock size={18} aria-hidden /> Pay ₹{fee} securely</>}
            </button>
            <p className="mt-3 text-center text-xs text-muted">Pay by UPI, card, netbanking or wallet. Your seat is confirmed only after the payment is verified. We never see or store your card, UPI PIN or OTP.</p>
            <button type="button" onClick={() => void refresh()} disabled={busy !== ''} className="mx-auto mt-4 flex items-center gap-1.5 text-sm font-semibold text-brand underline disabled:opacity-60">
              {busy === 'check' ? <Loader2 className="animate-spin" size={14} aria-hidden /> : <RefreshCw size={14} aria-hidden />} I already paid: check payment status</button>
          </div>
        )}
      </div>
    </div>
  )
}
