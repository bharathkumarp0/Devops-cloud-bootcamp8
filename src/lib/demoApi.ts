import { DEMO } from '../config'
import { markRegistered } from './registration'

/* ---------- Validation ---------- */
export type RegistrationValues = {
  name: string
  email: string
  whatsapp: string
  city: string
  college: string
  gradYear: string
  consent: boolean
  website: string
}

export type FieldName =
  | 'name'
  | 'email'
  | 'whatsapp'
  | 'city'
  | 'college'
  | 'gradYear'
  | 'consent'

export type FieldErrors = Partial<Record<FieldName, string>>

const NAME_RE = /^\p{L}[\p{L}.'\u2019-]*(?:\s+\p{L}[\p{L}.'\u2019-]*)+$/u
const CITY_RE = /^\p{L}[\p{L}\s.'\u2019,()-]{1,59}$/u
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/
const letters = (s: string) => (s.match(/\p{L}/gu) ?? []).length

export const normalizePhone = (raw: string) =>
  raw.replace(/[\s\-().]/g, '')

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
  if (!NAME_RE.test(name) || letters(name) < 3)
    e.name = 'Please enter your full name (first name and last name), using letters only.'
  if (!isValidEmail(v.email))
    e.email = 'Please enter a valid email address, like name@example.com.'
  if (!normalizeMobile(v.whatsapp))
    e.whatsapp = 'Enter a valid 10-digit Indian mobile number (it may start with +91).'
  const city = v.city.trim()
  if (!CITY_RE.test(city) || letters(city) < 2)
    e.city = 'Please enter your current city.'
  const college = v.college.trim()
  if (college.length < 3 || letters(college) < 3)
    e.college = 'Please enter your college name.'
  if (!/^\d{4}$/.test(v.gradYear) || +v.gradYear < 2015 || +v.gradYear > 2040)
    e.gradYear = 'Please choose your graduation (pass-out) year.'
  if (!v.consent)
    e.consent = 'Please tick the box to agree before registering.'
  return e
}

/* ---------- Access token storage ---------- */
const TOKEN_KEY = 'bootcamp_demo_token'
let memoryToken: string | null = null

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || memoryToken
  } catch {
    return memoryToken
  }
}

export function storeToken(token: string) {
  memoryToken = token
  markRegistered()
  try {
    window.localStorage.setItem(TOKEN_KEY, token)
  } catch {
    /* storage blocked: memory fallback */
  }
}

export function clearToken() {
  memoryToken = null
  try {
    window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

/* ---------- API calls ---------- */
type Fail = { ok: false; code: string; message: string }

export type RegisterResult =
  | { ok: true; token: string; firstName: string }
  | Fail

export type VerifyResult =
  | { ok: true; videoUrl: string; firstName: string }
  | {
      ok: false
      code: 'invalid' | 'expired' | 'revoked' | 'network' | 'not_configured' | 'error'
      message: string
    }

export type Profile = {
  registrationId: string
  registeredOn: string
  name: string
  email: string
  whatsapp: string
  city: string
  college: string
  gradYear: string
  enrollmentStatus: string
  completion: string
  payment: {
    status: string
    feeInr: number
    amountInr: number | null
    paidOn: string
    reference: string
    method: string
  }
  certificate: {
    issued: boolean
    id: string
    issuedOn: string
  }
}

export type PaymentState = {
  status: string
  method: string
  feeInr: number
}

export type PaymentOrder = {
  keyId: string
  orderId: string
  amount: number
  currency: string
  mode: 'test' | 'live'
  description: string
  prefill: {
    name: string
    email: string
    contact: string
  }
}

export type PaymentCall<T> =
  | ({ ok: true } & T)
  | { ok: false; code: string; message: string }

export type ProfileResult =
  | { ok: true; profile: Profile }
  | {
      ok: false
      code: 'invalid' | 'expired' | 'revoked' | 'network' | 'not_configured' | 'error'
      message: string
    }

const NETWORK_MESSAGE =
  'We could not reach the server. Please check your connection and try again.'

async function post(
  body: unknown,
  timeoutMs = 25000
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; code: 'not_configured' | 'network' | 'error' }
> {
  if (!DEMO.apiUrl) return { ok: false, code: 'not_configured' }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(DEMO.apiUrl, {
      method: 'POST',
      redirect: 'follow',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    })

    if (!res.ok) return { ok: false, code: 'network' }

    const data = JSON.parse(await res.text())
    if (!data || typeof data !== 'object')
      return { ok: false, code: 'error' }

    return { ok: true, data }
  } catch (err) {
    return {
      ok: false,
      code: err instanceof SyntaxError ? 'error' : 'network',
    }
  } finally {
    clearTimeout(timer)
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')

function transportFail(
  code: 'not_configured' | 'network' | 'error',
  what: string
): Fail {
  return {
    ok: false,
    code,
    message:
      code === 'not_configured'
        ? `${what} is not available yet. Please try again later.`
        : code === 'error'
          ? 'We got an unexpected response from the server. Please try again.'
          : NETWORK_MESSAGE,
  }
}

const serverFail = (
  d: Record<string, unknown>,
  fallback: string
): Fail => ({
  ok: false,
  code: str(d.code) || 'error',
  message: str(d.error) || fallback,
})

export async function registerForDemo(
  v: RegistrationValues
): Promise<RegisterResult> {
  const r = await post({
    action: 'register',
    name: v.name.trim(),
    email: v.email.trim(),
    whatsapp: v.whatsapp.trim(),
    city: v.city.trim(),
    college: v.college.trim(),
    gradYear: v.gradYear,
    consent: v.consent === true,
    website: v.website,
  })

  if (!r.ok) return transportFail(r.code, 'Registration')

  const d = r.data
  if (d.ok === true && str(d.token)) {
    return {
      ok: true,
      token: str(d.token),
      firstName: str(d.firstName),
    }
  }

  return serverFail(d, 'We could not complete your registration. Please try again.')
}

export async function requestLoginCode(
  email: string
): Promise<{ ok: true; message: string } | Fail> {
  const r = await post({
    action: 'requestLogin',
    email: email.trim(),
  })

  if (!r.ok) return transportFail(r.code, 'Sign in')

  return r.data.ok === true
    ? { ok: true, message: str(r.data.message) }
    : serverFail(r.data, 'We could not send the code. Please try again.')
}

export async function loginWithCode(
  email: string,
  code: string
): Promise<{ ok: true; token: string; firstName: string } | Fail> {
  const r = await post({
    action: 'login',
    email: email.trim(),
    code: code.trim(),
  })

  if (!r.ok) return transportFail(r.code, 'Sign in')

  const d = r.data

  return d.ok === true && str(d.token)
    ? {
        ok: true,
        token: str(d.token),
        firstName: str(d.firstName),
      }
    : serverFail(d, 'That code did not work. Please try again.')
}

export async function verifyAccess(token: string): Promise<VerifyResult> {
  const r = await post({ action: 'verify', token })

  if (!r.ok) {
    return {
      ok: false,
      code: r.code,
      message:
        r.code === 'not_configured'
          ? 'The demo is not available yet.'
          : NETWORK_MESSAGE,
    }
  }

  const d = r.data

  if (d.ok === true) {
    return {
      ok: true,
      videoUrl: str(d.videoUrl),
      firstName: str(d.firstName),
    }
  }

  if (d.code === 'video_not_configured') {
    return {
      ok: false,
      code: 'error',
      message:
        str(d.error) ||
        'The demo video is temporarily unavailable. Please contact the instructor.',
    }
  }

  const code =
    d.code === 'expired' || d.code === 'revoked' || d.code === 'invalid'
      ? d.code
      : 'invalid'

  return {
    ok: false,
    code,
    message:
      code === 'expired'
        ? 'Your demo access has expired.'
        : 'We could not verify your demo access.',
  }
}

export async function fetchProfile(token: string): Promise<ProfileResult> {
  const r = await post({ action: 'profile', token })

  if (!r.ok) {
    return {
      ok: false,
      code: r.code,
      message:
        r.code === 'not_configured'
          ? 'Profiles are not available yet.'
          : NETWORK_MESSAGE,
    }
  }

  const d = r.data
  const p = d.profile as Record<string, unknown> | undefined

  if (d.ok === true && p && typeof p === 'object') {
    const pay = (p.payment ?? {}) as Record<string, unknown>
    const cert = (p.certificate ?? {}) as Record<string, unknown>

    return {
      ok: true,
      profile: {
        registrationId: str(p.registrationId),
        registeredOn: str(p.registeredOn),
        name: str(p.name),
        email: str(p.email),
        whatsapp: str(p.whatsapp),
        city: str(p.city),
        college: str(p.college),
        gradYear: str(p.gradYear),
        enrollmentStatus: str(p.enrollmentStatus) || 'Not enrolled',
        completion: str(p.completion) || 'Not started',
        payment: {
          status: str(pay.status) || 'Not paid',
          feeInr: typeof pay.feeInr === 'number' ? pay.feeInr : 999,
          amountInr:
            typeof pay.amountInr === 'number' ? pay.amountInr : null,
          paidOn: str(pay.paidOn),
          reference: str(pay.reference),
          method: str(pay.method),
        },
        certificate: {
          issued: cert.issued === true,
          id: str(cert.id),
          issuedOn: str(cert.issuedOn),
        },
      },
    }
  }

  const code =
    d.code === 'expired' || d.code === 'revoked' || d.code === 'invalid'
      ? d.code
      : 'invalid'

  return {
    ok: false,
    code,
    message:
      code === 'expired'
        ? 'Your session has ended. Please sign in again.'
        : 'We could not verify your session. Please sign in again.',
  }
}

/* ---------- Payments (Razorpay) ---------- */
const parseState = (v: unknown): PaymentState => {
  const o = (v ?? {}) as Record<string, unknown>
  return {
    status: str(o.status) || 'Not paid',
    method: str(o.method),
    feeInr: typeof o.feeInr === 'number' ? o.feeInr : 999,
  }
}

function paymentFail(
  r:
    | { ok: false; code: 'not_configured' | 'network' | 'error' }
    | { ok: true; data: Record<string, unknown> }
): { ok: false; code: string; message: string } {
  if (r.ok) {
    const code = str(r.data.code) || 'error'

    const known: Record<string, string> = {
      invalid: 'Your session has ended. Please sign in again.',
      expired: 'Your session has ended. Please sign in again.',
      revoked: 'Payment is not available for this account.',
    }

    return {
      ok: false,
      code,
      message:
        str(r.data.error) ||
        known[code] ||
        'Something went wrong. Please try again.',
    }
  }

  return {
    ok: false,
    code: r.code,
    message:
      r.code === 'not_configured'
        ? 'Payments are not available yet.'
        : NETWORK_MESSAGE,
  }
}

/** Asks the server for a Razorpay order. The amount is decided on the server. */
export async function createPaymentOrder(
  token: string
): Promise<PaymentCall<{ order: PaymentOrder }>> {
  const r = await post({ action: 'createPaymentOrder', token })

  if (r.ok && r.data.ok === true) {
    const d = r.data
    const pf = (d.prefill ?? {}) as Record<string, unknown>

    return {
      ok: true,
      order: {
        keyId: str(d.keyId),
        orderId: str(d.orderId),
        amount: typeof d.amount === 'number' ? d.amount : 0,
        currency: str(d.currency) || 'INR',
        mode: d.mode === 'live' ? 'live' : 'test',
        description: str(d.description),
        prefill: {
          name: str(pf.name),
          email: str(pf.email),
          contact: str(pf.contact),
        },
      },
    }
  }

  return paymentFail(r)
}

/** Sends Razorpay's response to the server for verification. */
export async function verifyPayment(
  token: string,
  p: { orderId: string; paymentId: string; signature: string }
): Promise<PaymentCall<{ payment: PaymentState }>> {
  const r = await post(
    { action: 'verifyPayment', token, ...p },
    40000
  )

  return r.ok && r.data.ok === true
    ? { ok: true, payment: parseState(r.data.payment) }
    : paymentFail(r)
}

export async function checkPayment(
  token: string
): Promise<PaymentCall<{ payment: PaymentState }>> {
  const r = await post({ action: 'checkPayment', token }, 40000)

  return r.ok && r.data.ok === true
    ? { ok: true, payment: parseState(r.data.payment) }
    : paymentFail(r)
}
