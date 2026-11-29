      method: 'POST', redirect: 'follow', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body),
    })
    if (!res.ok) return { ok: false, code: 'network' }
    const data = JSON.parse(await res.text())
    if (!data || typeof data !== 'object') return { ok: false, code: 'error' }
    return { ok: true, data }
  } catch (err) {
    return { ok: false, code: err instanceof SyntaxError ? 'error' : 'network' }
  } finally {
    clearTimeout(timer)
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v : '')
function transportFail(code: 'not_configured' | 'network' | 'error', what: string): Fail {
  return { ok: false, code, message: code === 'not_configured' ? `${what} is not available yet. Please try again later.`
    : code === 'error' ? 'We got an unexpected response from the server. Please try again.' : NETWORK_MESSAGE }
}
const serverFail = (d: Record<string, unknown>, fallback: string): Fail => ({ ok: false, code: str(d.code) || 'error', message: str(d.error) || fallback })

export async function registerForDemo(v: RegistrationValues): Promise<RegisterResult> {
  const r = await post({
    action: 'register', name: v.name.trim(), email: v.email.trim(), whatsapp: v.whatsapp.trim(), city: v.city.trim(),
    college: v.college.trim(), gradYear: v.gradYear, consent: v.consent === true, website: v.website,
  })
  if (!r.ok) return transportFail(r.code, 'Registration')
  const d = r.data
  // Unlock ONLY on an explicit server confirmation that includes a token.
  if (d.ok === true && str(d.token)) return { ok: true, token: str(d.token), firstName: str(d.firstName) }
  return serverFail(d, 'We could not complete your registration. Please try again.')
}

export async function requestLoginCode(email: string): Promise<{ ok: true; message: string } | Fail> {
  const r = await post({ action: 'requestLogin', email: email.trim() })
  if (!r.ok) return transportFail(r.code, 'Sign in')
  return r.data.ok === true ? { ok: true, message: str(r.data.message) } : serverFail(r.data, 'We could not send the code. Please try again.')
}

export async function loginWithCode(email: string, code: string): Promise<{ ok: true; token: string; firstName: string } | Fail> {
  const r = await post({ action: 'login', email: email.trim(), code: code.trim() })
  if (!r.ok) return transportFail(r.code, 'Sign in')
  const d = r.data
  return d.ok === true && str(d.token) ? { ok: true, token: str(d.token), firstName: str(d.firstName) } : serverFail(d, 'That code did not work. Please try again.')
}

export async function verifyAccess(token: string): Promise<VerifyResult> {
  const r = await post({ action: 'verify', token })
  if (!r.ok) return { ok: false, code: r.code, message: r.code === 'not_configured' ? 'The demo is not available yet.' : NETWORK_MESSAGE }
  const d = r.data
  if (d.ok === true) return { ok: true, videoUrl: str(d.videoUrl), firstName: str(d.firstName) }
  if (d.code === 'video_not_configured') return { ok: false, code: 'error', message: str(d.error) || 'The demo video is temporarily unavailable. Please contact the instructor.' }
  const code = d.code === 'expired' || d.code === 'revoked' || d.code === 'invalid' ? d.code : 'invalid'
  return { ok: false, code, message: code === 'expired' ? 'Your demo access has expired.' : 'We could not verify your demo access.' }
}

export async function fetchProfile(token: string): Promise<ProfileResult> {
  const r = await post({ action: 'profile', token })
  if (!r.ok) return { ok: false, code: r.code, message: r.code === 'not_configured' ? 'Profiles are not available yet.' : NETWORK_MESSAGE }
  const d = r.data
  const p = d.profile as Record<string, unknown> | undefined
  if (d.ok === true && p && typeof p === 'object') {
    const pay = (p.payment ?? {}) as Record<string, unknown>
    const cert = (p.certificate ?? {}) as Record<string, unknown>
    return {
      ok: true,
      profile: {
        registrationId: str(p.registrationId), registeredOn: str(p.registeredOn), name: str(p.name), email: str(p.email), whatsapp: str(p.whatsapp),
        city: str(p.city), college: str(p.college), gradYear: str(p.gradYear), enrollmentStatus: str(p.enrollmentStatus) || 'Not enrolled', completion: str(p.completion) || 'Not started',
        payment: { status: str(pay.status) || 'Not paid', feeInr: typeof pay.feeInr === 'number' ? pay.feeInr : 999, amountInr: typeof pay.amountInr === 'number' ? pay.amountInr : null, paidOn: str(pay.paidOn), reference: str(pay.reference), method: str(pay.method) },
        certificate: { issued: cert.issued === true, id: str(cert.id), issuedOn: str(cert.issuedOn) },
      },
    }
  }
  const code = d.code === 'expired' || d.code === 'revoked' || d.code === 'invalid' ? d.code : 'invalid'
  return { ok: false, code, message: code === 'expired' ? 'Your session has ended. Please sign in again.' : 'We could not verify your session. Please sign in again.' }
}

/* ---------- Payments (Razorpay) ---------- */
const parseState = (v: unknown): PaymentState => {
  const o = (v ?? {}) as Record<string, unknown>
  return { status: str(o.status) || 'Not paid', method: str(o.method), feeInr: typeof o.feeInr === 'number' ? o.feeInr : 999 }
}
function paymentFail(r: { ok: false; code: 'not_configured' | 'network' | 'error' } | { ok: true; data: Record<string, unknown> }): { ok: false; code: string; message: string } {
  if (r.ok) {
    const code = str(r.data.code) || 'error'
    const known: Record<string, string> = { invalid: 'Your session has ended. Please sign in again.', expired: 'Your session has ended. Please sign in again.', revoked: 'Payment is not available for this account.' }
    return { ok: false, code, message: str(r.data.error) || known[code] || 'Something went wrong. Please try again.' }
  }
  return { ok: false, code: r.code, message: r.code === 'not_configured' ? 'Payments are not available yet.' : NETWORK_MESSAGE }
}

/** Asks the server for a Razorpay order. The amount is decided on the server, never in the browser. */
export async function createPaymentOrder(token: string): Promise<PaymentCall<{ order: PaymentOrder }>> {
  const r = await post({ action: 'createPaymentOrder', token })
  if (r.ok && r.data.ok === true) {
    const d = r.data, pf = (d.prefill ?? {}) as Record<string, unknown>
    return { ok: true, order: { keyId: str(d.keyId), orderId: str(d.orderId), amount: typeof d.amount === 'number' ? d.amount : 0, currency: str(d.currency) || 'INR', mode: d.mode === 'live' ? 'live' : 'test', description: str(d.description), prefill: { name: str(pf.name), email: str(pf.email), contact: str(pf.contact) } } }
  }
  return paymentFail(r)
}
/** Sends what Razorpay returned to the server, which verifies it with Razorpay before marking the student Paid. */
export async function verifyPayment(token: string, p: { orderId: string; paymentId: string; signature: string }): Promise<PaymentCall<{ payment: PaymentState }>> {
  const r = await post({ action: 'verifyPayment', token, ...p }, 40000)
  return r.ok && r.data.ok === true ? { ok: true, payment: parseState(r.data.payment) } : paymentFail(r)
}
export async function checkPayment(token: string): Promise<PaymentCall<{ payment: PaymentState }>> {
  const r = await post({ action: 'checkPayment', token }, 40000)
  return r.ok && r.data.ok === true ? { ok: true, payment: parseState(r.data.payment) } : paymentFail(r)
}
