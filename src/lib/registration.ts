import { useSyncExternalStore } from 'react'

// "Registered" is only a UI hint (it switches Register buttons to "Pay & Book Your Seat").
// It is NOT access control: demo access is still verified by the server (see demoApi.ts).
const FLAG = 'bootcamp_registered'
const TOKEN_KEY = 'bootcamp_demo_token' // same key as demoApi.ts, so earlier registrants are recognised too
const CHANGED = 'bootcamp:registered-changed'
export const OPEN_REGISTRATION = 'bootcamp:open-registration'
export const OPEN_PAYMENT = 'bootcamp:open-payment'

export function isRegistered(): boolean {
  try { return localStorage.getItem(FLAG) === '1' || !!localStorage.getItem(TOKEN_KEY) } catch { return false }
}
export function markRegistered() {
  try { localStorage.setItem(FLAG, '1') } catch { /* storage blocked */ }
  window.dispatchEvent(new Event(CHANGED))
}
function subscribe(cb: () => void) {
  window.addEventListener(CHANGED, cb); window.addEventListener('storage', cb)
  return () => { window.removeEventListener(CHANGED, cb); window.removeEventListener('storage', cb) }
}
export const useRegistered = () => useSyncExternalStore(subscribe, isRegistered, () => false)
export const openRegistration = () => window.dispatchEvent(new Event(OPEN_REGISTRATION))
