import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { ArrowRight, CreditCard } from 'lucide-react'
import type { ReactNode } from 'react'
import { openRegistration, useRegistered } from '../lib/registration'
import { startPayment } from '../lib/payment'
import { checkPayment, getStoredToken } from '../lib/demoApi'

export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.45, delay }}>
      {children}
    </motion.div>
  )
}

/** Not registered: opens the (free) registration. Registered: becomes the "Pay & Book Your Seat" button. */
export function RegisterButton({ label = 'Register Now', paidLabel = 'Pay & Book Your Seat', variant = 'primary', className = '' }:
  { label?: string; paidLabel?: string; variant?: 'primary' | 'light'; className?: string }) {
  const registered = useRegistered()
  const [paid, setPaid] = useState(false)
  useEffect(() => {
    let active = true
    const refresh = async () => {
      if (!registered) { if (active) setPaid(false); return }
      const token = getStoredToken()
      if (!token) return
      const result = await checkPayment(token)
      if (active && result.ok) setPaid(result.payment.status.toLowerCase() === 'paid')
    }
    const changed = () => { void refresh() }
    void refresh()
    window.addEventListener('bootcamp:payment-updated', changed)
    window.addEventListener('focus', changed)
    return () => { active = false; window.removeEventListener('bootcamp:payment-updated', changed); window.removeEventListener('focus', changed) }
  }, [registered])
  const styles = variant === 'primary'
    ? 'bg-brand text-white hover:bg-navy shadow-lift'
    : 'bg-white text-navy hover:bg-soft'
  return (
    <button type="button" onClick={paid ? undefined : registered ? startPayment : openRegistration} disabled={paid}
      aria-label={paid ? 'Payment confirmed, seat booked' : registered ? paidLabel : label}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan/50 disabled:cursor-default disabled:opacity-90 ${styles} ${className}`}>
      {paid ? <>Seat Booked <span aria-hidden>✓</span></> : registered ? <>{paidLabel} <CreditCard size={18} aria-hidden /></> : <>{label} <ArrowRight size={18} aria-hidden /></>}
    </button>
  )
}

export function SectionHeading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-8 max-w-2xl text-center md:mb-10">
      <h2 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-muted">{sub}</p>}
    </div>
  )
}
