import { lazy, Suspense, useEffect, useState } from 'react'
import { RegistrationModal } from './RegistrationModal'
import { OPEN_PAYMENT, OPEN_REGISTRATION } from '../lib/registration'
const PaymentModal = lazy(() => import('./PaymentModal'))

/** Mount once per page. Any button can open these through window events (see lib/registration.ts). */
export default function Overlays() {
  const [reg, setReg] = useState(false)
  const [pay, setPay] = useState(false)
  useEffect(() => {
    const r = () => setReg(true), p = () => setPay(true)
    window.addEventListener(OPEN_REGISTRATION, r); window.addEventListener(OPEN_PAYMENT, p)
    return () => { window.removeEventListener(OPEN_REGISTRATION, r); window.removeEventListener(OPEN_PAYMENT, p) }
  }, [])
  return <><RegistrationModal open={reg} onClose={() => setReg(false)} />{pay && <Suspense fallback={null}><PaymentModal open={pay} onClose={() => setPay(false)} /></Suspense>}</>
}
