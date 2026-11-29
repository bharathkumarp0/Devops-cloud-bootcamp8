import { DEMO } from '../config'
import { markRegistered } from './registration'

/* ---------- Validation (mirrors the server-side rules in apps-script/Code.gs; every field is required) ---------- */
export type RegistrationValues = {
  name: string; email: string; whatsapp: string; city: string; college: string; gradYear: string
  consent: boolean; website: string // `website` is a hidden honeypot field; real users leave it empty
}
export type FieldName = 'name' | 'email' | 'whatsapp' | 'city' | 'college' | 'gradYear' | 'consent'
export type FieldErrors = Partial<Record<FieldName, string>>

const NAME_RE = /^\p{L}[\p{L}.'\u2019-]*(?:\s+\p{L}[\p{L}.'\u2019-]*)+$/u
const CITY_RE = /^\p{L}[\p{L}\s.'\u2019,()-]{1,59}$/u
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/
const letters = (s: string) => (s.match(/\p{L}/gu) ?? []).length

export const normalizePhone = (raw: string) => raw.replace(/[\s\-().]/g, '')

/** Indian mobile: 10 digits starting 6-9, optional +91 / 91 / 0 prefix. Returns the 10 digits, or null. */
export function normalizeMobile(raw: string): string | null {
  let d = normalizePhone(raw)
  if (!/^\+?\d+$/.test(d)) return null
  d = d.replace(/^\+/, '')
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2)
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (!/^[6-9]\d{9}$/.test(d) || /^(\d)\1{9}$/.test(d)) return null
  return d
}

export function isValidEmail(raw: string): boolean {
  const e = raw.trim().toLowerCase()
  if (e.length > 254 || !EMAIL_RE.test(e) || e.includes('..')) return false
  const local = e.split('@')[0]
  return local.length <= 64 && !local.startsWith('.') && !local.endsWith('.')
}

export function validateRegistration(v: RegistrationValues): FieldErrors {
  const e: FieldErrors = {}
  const name = v.name.trim().replace(/\s+/g, ' ')
  if (!NAME_RE.test(name) || letters(name) < 3) e.name = 'Please enter your full name (first name and last name), using letters only.'
  if (!isValidEmail(v.email)) e.email = 'Please enter a valid email address, like name@example.com.'
  if (!normalizeMobile(v.whatsapp)) e.whatsapp = 'Enter a valid 10-digit Indian mobile number (it may start with +91).'
  const city = v.city.trim()
  if (!CITY_RE.test(city) || letters(city) < 2) e.city = 'Please enter your current city.'
  const college = v.college.trim()
  if (college.length < 3 || letters(college) < 3) e.college = 'Please enter your college name.'
  if (!/^\d{4}$/.test(v.gradYear) || +v.gradYear < 2015 || +v.gradYear > 2040) e.gradYear = 'Please choose your graduation (pass-out) year.'
  if (!v.consent) e.consent = 'Please tick the box to agree before registering.'
  return e
}

/* ---------- Access token storage (a convenience only: the server decides access) ---------- */
const TOKEN_KEY = 'bootcamp_demo_token'
let memoryToken: string | null = null

export function getStoredToken(): string | null {
  try { return window.localStorage.getItem(TOKEN_KEY) || memoryToken } catch { return memoryToken }
}
export function storeToken(token: string) {
  memoryToken = token
  markRegistered()
  try { window.localStorage.setItem(TOKEN_KEY, token) } catch { /* storage blocked: memory fallback */ }
}
export function clearToken() {
  memoryToken = null
  try { window.localStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ }
}

/* ---------- API calls ---------- */
type Fail = { ok: false; code: string; message: string }
export type RegisterResult = { ok: true; token: string; firstName: string } | Fail
export type VerifyResult =
  | { ok: true; videoUrl: string; firstName: string }
  | { ok: false; code: 'invalid' | 'expired' | 'revoked' | 'network' | 'not_configured' | 'error'; message: string }

export type Profile = {
  registrationId: string; registeredOn: string; name: string; email: string; whatsapp: string; city: string
  college: string; gradYear: string; enrollmentStatus: string; completion: string
  payment: { status: string; feeInr: number; amountInr: number | null; paidOn: string; reference: string; method: string }
  certificate: { issued: boolean; id: string; issuedOn: string }
}
export type PaymentState = { status: string; method: string; feeInr: number }
export type PaymentOrder = { keyId: string; orderId: string; amount: number; currency: string; mode: 'test' | 'live'; description: string; prefill: { name: string; email: string; contact: string } }
export type PaymentCall<T> = ({ ok: true } & T) | { ok: false; code: string; message: string }
export type ProfileResult = { ok: true; profile: Profile } | { ok: false; code: 'invalid' | 'expired' | 'revoked' | 'network' | 'not_configured' | 'error'; message: string }

const NETWORK_MESSAGE = 'We could not reach the server. Please check your connection and try again.'

async function post(body: unknown, timeoutMs = 25000): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; code: 'not_configured' | 'network' | 'error' }> {
  if (!DEMO.apiUrl) return { ok: false, code: 'not_configured' }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    // text/plain keeps this a "simple" CORS request (Apps Script does not answer preflights),
    // while the response stays readable so we can confirm the server really saved the data.
    const res = await fetch(DEMO.apiUrl, {
