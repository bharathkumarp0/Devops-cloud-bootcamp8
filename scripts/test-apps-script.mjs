// Automated checks for apps-script/Code.gs logic. Run: npm run test:api
// Uses in-memory stand-ins for Google services, so it proves the logic, not your live deployment.
import assert from 'node:assert/strict'
import { createApi } from './apps-script-harness.mjs'

const good = { action: 'register', name: 'Asha Rao', email: 'Asha.Rao@Example.com ', whatsapp: '+91 98765 43210', city: 'Ballari', college: 'RYMEC, Ballari', gradYear: '2026', consent: true, website: '' }
let passed = 0
const test = async (name, fn) => { await fn(); passed++; console.log('  ok  ' + name) }
const mk = (o = {}) => createApi({ quiet: true, videoUrl: 'https://example.com/full-demo.mp4', ...o })
const api = mk()
const rows = (a = api) => a.sheet().rows.length - 1
const cell = (a, row, h) => a.sheet().rows[row][a.headers().indexOf(h)]
const setCell = (a, row, h, v) => { a.sheet().rows[row][a.headers().indexOf(h)] = v }
const code6 = (a) => a.outbox.at(-1).body.match(/\b(\d{6})\b/)[1]

await test('sheet has the 17 admin columns plus the profile, payment and certificate columns', () => {
  assert.equal(api.headers().length, 29)
  assert.equal(api.headers()[0], 'Registration ID'); assert.equal(api.headers()[16], 'Remarks'); assert.equal(api.headers()[17], 'City')
})

await test('valid registration is saved to the sheet AND copied to the Google Form', () => {
  const r = api.call(good)
  assert.equal(r.ok, true); assert.equal(r.firstName, 'Asha'); assert.equal(r.formSync, 'Synced'); assert.equal(rows(), 1)
  assert.equal(cell(api, 1, 'Email'), 'asha.rao@example.com'); assert.equal(cell(api, 1, 'WhatsApp'), '9876543210')
  assert.equal(cell(api, 1, 'City'), 'Ballari'); assert.equal(cell(api, 1, 'Registration source'), 'Website Demo')
  assert.equal(cell(api, 1, 'Consent status'), 'Consented'); assert.equal(cell(api, 1, 'Demo watched status'), 'Unknown')
  assert.equal(cell(api, 1, 'Google Form sync'), 'Synced')
  const post = api.formPosts[0].payload
  assert.deepEqual({ ...post }, { 'entry.111': 'Asha Rao', 'entry.222': 'asha.rao@example.com', 'entry.333': '9876543210', 'entry.444': 'Ballari', 'entry.555': '2026', 'entry.666': 'RYMEC, Ballari' })
})

await test('every field is mandatory and checked; bad input saves nothing', () => {
  const bad = [
    { name: '' }, { name: 'Asha' }, { name: 'A1 Rao' }, { name: 'x y' }, { name: 'Asha 123' },
    { email: '' }, { email: 'a@b' }, { email: 'not-an-email' }, { email: 'asha..rao@x.com' }, { email: '.asha@x.com' }, { email: 'as ha@x.com' },
    { whatsapp: '' }, { whatsapp: '12345' }, { whatsapp: '5876543210' }, { whatsapp: '9999999999' }, { whatsapp: '+1 4155552671' }, { whatsapp: '98765432101' }, { whatsapp: 'abcdefghij' },
    { city: '' }, { city: '12' }, { college: '' }, { college: 'ab' }, { college: '1234' },
    { gradYear: '' }, { gradYear: '26' }, { gradYear: '2010' }, { gradYear: '2041' }, { gradYear: 'abcd' },
    { consent: false }, { consent: 'true' }, { website: 'http://spam.example' },
  ]
  for (const patch of bad) {
    const r = api.call({ ...good, email: 'x' + Math.random().toString(36).slice(2) + '@example.com', ...patch })
    assert.equal(r.ok, false, JSON.stringify(patch)); assert.equal(r.token, undefined)
  }
  assert.equal(rows(), 1); assert.equal(api.formPosts.length, 1)
})

await test('accepted variants: 0/91 prefixes, initials, accents, trailing spaces', () => {
  for (const [i, patch] of [{ whatsapp: '098765 43211' }, { whatsapp: '919876543212' }, { name: 'Ananya K.' }, { name: 'José  Mathew' }, { name: "Ravi O'Neil-Kumar" }].entries()) {
    const r = api.call({ ...good, email: `ok${i}@example.com`, ...patch })
    assert.equal(r.ok, true, JSON.stringify(patch))
  }
})

await test('a registered email can not register again and gets NO token', () => {
  const before = rows(), posts = api.formPosts.length
  const r = api.call({ ...good, email: '  ASHA.RAO@example.com', name: 'Someone Else' })
  assert.equal(r.ok, false); assert.equal(r.code, 'already_registered'); assert.equal(r.token, undefined)
  assert.equal(rows(), before); assert.equal(api.formPosts.length, posts); assert.equal(cell(api, 1, 'Student name'), 'Asha Rao')
})

await test('a Google Form failure never blocks or loses the registration, and can be retried', () => {
  const a = mk(); a.setFormMode('fail')
  const r = a.call(good)
  assert.equal(r.ok, true); assert.match(r.formSync, /^Failed/); assert.equal(rows(a), 1); assert.match(cell(a, 1, 'Google Form sync'), /^Failed/)
  a.setFormMode('ok'); a.run('retryFormSync')
  assert.equal(cell(a, 1, 'Google Form sync'), 'Synced'); assert.equal(a.formPosts.length, 1)
  const b = mk(); b.setFormMode('throw'); assert.match(b.call(good).formSync, /^Failed/)
  const c = mk({ formHtml: '<html>nothing</html>' }); assert.equal(c.call(good).formSync, 'Failed: form fields not detected')
  const d = mk({ formHtml: '' }); d.props.set('FORM_ENTRY_MAP', JSON.stringify({ name: 'entry.1', email: 'entry.2', whatsapp: 'entry.3', city: 'entry.4', gradYear: 'entry.5', college: 'entry.6' }))
  assert.equal(d.call(good).formSync, 'Synced') // manual entry map overrides detection
})

await test('a form that asks for sign-in is reported as a failure (not "Synced"); email failures are reported clearly', () => {
  const a = mk(); a.setFormMode('signin'); assert.match(a.call(good).formSync, /^Failed: the form asks people to sign in/)
  const b = mk(); b.call(good); b.setMailMode('throw')
  const r = b.call({ action: 'requestLogin', email: 'asha.rao@example.com' })
  assert.equal(r.ok, false); assert.equal(r.code, 'email_failed')
  b.setMailMode('ok'); assert.equal(b.call({ action: 'requestLogin', email: 'asha.rao@example.com' }).ok, true) // not stuck in the 60s wait
})

await test('testSetup() self-check passes on a correctly set up project and reports the version', () => {
  const a = mk(); const lines = a.run('testSetup')
  assert.ok(lines.length === 7 && lines.every((l) => l.startsWith('PASS')), lines.join('\n'))
  assert.match(JSON.parse(a.doGetRaw()).version, /razorpay/)
})

await test('malformed or oversized bodies are rejected', () => {
  assert.equal(JSON.parse(api.doPostRaw('{nope')).ok, false)
  assert.equal(JSON.parse(api.doPostRaw('x'.repeat(6000))).ok, false)
  assert.equal(api.call({ action: 'other' }).ok, false)
})

await test('formula-injection characters are stripped', () => {
  const r = api.call({ ...good, email: 'inj@example.com', name: '=Evil Kumar', city: '+Ballari', college: '+cmd|calc college' })
  assert.equal(r.ok, true)
  const last = api.sheet().rows.length - 1
  for (const h of ['Student name', 'City', 'College']) assert.ok(!/^[=+\-@]/.test(cell(api, last, h)), h)
})

await test('email-code sign-in: code only for registered emails, same reply either way', () => {
  const a = mk(); a.call(good)
  const miss = a.call({ action: 'requestLogin', email: 'nobody@example.com' })
  const hit = a.call({ action: 'requestLogin', email: 'asha.rao@example.com' })
  assert.equal(miss.ok, true); assert.equal(hit.ok, true); assert.equal(miss.message, hit.message)
  assert.equal(a.outbox.length, 1); assert.equal(a.outbox[0].to, 'asha.rao@example.com')
  assert.equal(a.call({ action: 'requestLogin', email: 'asha.rao@example.com' }).code, 'wait')
  assert.equal(a.call({ action: 'requestLogin', email: 'bad' }).ok, false)
  assert.equal(a.call({ action: 'login', email: 'asha.rao@example.com', code: '000000' }).ok, false)
  const l = a.call({ action: 'login', email: 'asha.rao@example.com', code: code6(a) })
  assert.equal(l.ok, true); assert.equal(l.firstName, 'Asha'); assert.ok(l.token.split('.').length === 3)
  assert.equal(a.call({ action: 'login', email: 'asha.rao@example.com', code: code6(a) }).ok, false) // one use only
})

await test('sign-in code locks after 5 wrong tries and expires after 10 minutes', () => {
  const a = mk(); a.call(good)
  a.call({ action: 'requestLogin', email: 'asha.rao@example.com' }); const code = code6(a)
  for (let i = 0; i < 5; i++) a.call({ action: 'login', email: 'asha.rao@example.com', code: '111111' === code ? '222222' : '111111' })
  assert.equal(a.call({ action: 'login', email: 'asha.rao@example.com', code }).ok, false)
  a.advance(61000); a.call({ action: 'requestLogin', email: 'asha.rao@example.com' }); const fresh = code6(a)
  a.advance(11 * 60000)
  assert.equal(a.call({ action: 'login', email: 'asha.rao@example.com', code: fresh }).ok, false)
})

const { token } = api.call({ ...good, email: 'profile.user@example.com', name: 'Priya Nair', city: 'Mysuru' })

await test('profile shows the student their own details; payment and certificate default to not paid / not issued', () => {
  const r = api.call({ action: 'profile', token })
  assert.equal(r.ok, true)
  const p = r.profile
  assert.equal(p.name, 'Priya Nair'); assert.equal(p.email, 'profile.user@example.com'); assert.equal(p.city, 'Mysuru')
  assert.equal(p.college, 'RYMEC, Ballari'); assert.equal(p.gradYear, '2026'); assert.equal(p.whatsapp, '9876543210')
  assert.equal(p.payment.status, 'Not paid'); assert.equal(p.payment.feeInr, 999); assert.equal(p.payment.amountInr, null)
  assert.equal(p.certificate.issued, false); assert.equal(p.certificate.id, '')
})

await test('payment details set by the admin in the sheet appear in the profile', () => {
  const row = api.sheet().rows.length - 1
  setCell(api, row, 'Payment status', 'Paid'); setCell(api, row, 'Amount paid (INR)', '999')
  setCell(api, row, 'Payment date', '2026-12-01'); setCell(api, row, 'Payment reference', 'pay_TEST123'); setCell(api, row, 'Enrollment status', 'Enrolled')
  const p = api.call({ action: 'profile', token }).profile
  assert.deepEqual(p.payment, { status: 'Paid', feeInr: 999, amountInr: 999, paidOn: '2026-12-01', reference: 'pay_TEST123', method: '' })
  assert.equal(p.enrollmentStatus, 'Enrolled')
})

await test('certificate appears only when the admin marks it Issued, with a stable ID', () => {
  const row = api.sheet().rows.length - 1
  assert.equal(api.call({ action: 'profile', token }).profile.certificate.issued, false)
  setCell(api, row, 'Course completion status', 'Completed'); setCell(api, row, 'Certificate status', 'Issued')
  const c1 = api.call({ action: 'profile', token }).profile.certificate
  assert.equal(c1.issued, true); assert.match(c1.id, /^CERT-[A-Z0-9]{8}$/); assert.match(c1.issuedOn, /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(api.call({ action: 'profile', token }).profile.certificate, c1)
  assert.equal(cell(api, row, 'Certificate ID'), c1.id)
})

await test('profile and verify reject bad tokens and leak nothing', () => {
  const [id, exp, sig] = token.split('.')
  for (const t of [`${id}.${Number(exp) + 99999999}.${sig}`, `${id}.${exp}.${sig.slice(0, -2)}AA`, 'REG-ABCDEFGH.9999999999999.abc', '', 'a.b', null, 123]) {
    for (const action of ['profile', 'verify']) {
      const raw = api.doPostRaw(JSON.stringify({ action, token: t }))
      assert.equal(JSON.parse(raw).ok, false); assert.ok(!raw.includes('@example.com') && !raw.includes('example.com/full'))
    }
  }
  assert.equal(api.call({ action: 'profile' }).ok, false)
  assert.equal(createApi({ quiet: true }).call({ action: 'profile', token }).ok, false) // other deployment, other secret
})

await test('valid token verifies and returns the demo video URL; opening it is not "watched"', () => {
  const v = api.call({ action: 'verify', token })
  assert.equal(v.ok, true); assert.equal(v.videoUrl, 'https://example.com/full-demo.mp4')
  assert.equal(cell(api, api.sheet().rows.length - 1, 'Demo watched status'), 'Unknown')
})

await test('revoking access blocks verify, profile, sign-in and re-registration', () => {
  const row = api.sheet().rows.length - 1
  setCell(api, row, 'Demo access status', 'Revoked')
  assert.equal(api.call({ action: 'verify', token }).code, 'revoked'); assert.equal(api.call({ action: 'profile', token }).code, 'revoked')
  const before = api.outbox.length; api.call({ action: 'requestLogin', email: 'profile.user@example.com' }); assert.equal(api.outbox.length, before)
  setCell(api, row, 'Demo access status', 'Granted'); assert.equal(api.call({ action: 'profile', token }).ok, true)
})

await test('expired tokens are rejected', async () => {
  const a = mk(); a.props.set('TOKEN_TTL_HOURS', '0.0002')
  const t = a.call(good).token
  assert.equal(a.call({ action: 'profile', token: t }).ok, true)
  await new Promise((r) => setTimeout(r, 1000))
  assert.equal(a.call({ action: 'profile', token: t }).code, 'expired')
})

await test('non-https or missing demo video URL is never returned', () => {
  const a = mk({ videoUrl: 'http://insecure.example/v.mp4' }); assert.equal(a.call({ action: 'verify', token: a.call(good).token }).videoUrl, '')
  const b = createApi({ quiet: true }); assert.equal(b.call({ action: 'verify', token: b.call(good).token }).videoUrl, '')
})


/* ------------------------------ Razorpay payments ------------------------------ */
const reg = (a, email = 'stu@example.com', name = 'Priya Nair') => a.call({ ...good, email, name })
const order = (a, token) => a.call({ action: 'createPaymentOrder', token })
const verify = (a, token, o, p) => a.call({ action: 'verifyPayment', token, orderId: o, paymentId: p.paymentId, signature: p.signature })

await test('creating an order: the amount is fixed on the server, the secret never leaves it', () => {
  const a = mk(); const { token } = reg(a)
  const o = order(a, token)
  assert.equal(o.ok, true); assert.equal(o.keyId, a.rzp.keyId); assert.equal(o.amount, 99900); assert.equal(o.currency, 'INR'); assert.equal(o.mode, 'test')
  assert.match(o.orderId, /^order_/); assert.equal(o.prefill.contact, '+919876543210'); assert.equal(o.prefill.email, 'asha.rao@example.com'.replace('asha.rao', 'stu'))
  const stored = a.rzp.orders.get(o.orderId); assert.equal(stored.amount, 99900); assert.match(stored.receipt, /^REG-/)
  assert.equal(cell(a, 1, 'Razorpay order ID'), o.orderId)
  assert.equal(order(a, token).orderId, o.orderId, 'an unpaid order is reused')   // no pile of orders
  assert.equal(a.rzp.orders.size, 1)
  for (const raw of [JSON.stringify(o), a.doPostRaw(JSON.stringify({ action: 'profile', token })), a.doPostRaw(JSON.stringify({ action: 'verify', token }))]) assert.ok(!raw.includes(a.rzp.secret), 'secret leaked')
})

await test('a client can not choose the amount, and bad or revoked access is refused', () => {
  const a = mk(); const { token } = reg(a)
  const o = a.call({ action: 'createPaymentOrder', token, amount: 1, amountInr: 1 }); assert.equal(o.amount, 99900)
  assert.equal(order(a, token.slice(0, -3) + 'abc').ok, false); assert.equal(a.call({ action: 'createPaymentOrder' }).ok, false)
  setCell(a, 1, 'Demo access status', 'Revoked'); assert.equal(order(a, token).code, 'revoked')
  const n = mk({ razorpay: false }); assert.equal(order(n, reg(n).token).code, 'payment_not_configured')
})

await test('a correctly signed, captured payment marks the student Paid', () => {
  const a = mk(); const { token } = reg(a); const o = order(a, token)
  const pay = a.rzp.pay(o.orderId)
  const v = verify(a, token, o.orderId, pay)
  assert.equal(v.ok, true); assert.equal(v.payment.status, 'Paid')
  assert.equal(cell(a, 1, 'Payment status'), 'Paid'); assert.equal(cell(a, 1, 'Amount paid (INR)'), '999'); assert.equal(cell(a, 1, 'Verification method'), 'Razorpay')
  assert.equal(cell(a, 1, 'Payment reference'), pay.paymentId); assert.equal(cell(a, 1, 'Razorpay payment ID'), pay.paymentId); assert.equal(cell(a, 1, 'Enrollment status'), 'Enrolled')
  const p = a.call({ action: 'profile', token }).profile; assert.equal(p.payment.status, 'Paid'); assert.equal(p.payment.amountInr, 999); assert.equal(p.enrollmentStatus, 'Enrolled')
  assert.equal(order(a, token).code, 'already_paid')
  assert.equal(verify(a, token, o.orderId, pay).ok, true) // repeating the same confirmation is harmless
})

await test('forged or wrong payments never mark a student Paid', () => {
  const a = mk(); const { token } = reg(a); const o = order(a, token).orderId
  const real = a.rzp.pay(o)
  const forged = { paymentId: real.paymentId, signature: a.rzp.sign(o, real.paymentId, 'some_other_secret') }
  assert.equal(verify(a, token, o, forged).code, 'invalid_signature')
  assert.equal(verify(a, token, o, { paymentId: real.paymentId, signature: 'zz' }).code, 'invalid_payment')
  assert.equal(verify(a, token, 'order_notreal12345', { paymentId: 'pay_notreal123456', signature: 'a'.repeat(64) }).ok, false)
  const cheap = a.rzp.pay(o, { amount: 100 }); assert.equal(verify(a, token, o, cheap).code, 'amount_mismatch')           // a Rs 1 payment on a Rs 999 order
  const failed = a.rzp.pay(o, { status: 'failed' }); assert.equal(verify(a, token, o, failed).code, 'not_captured')
  assert.equal(cell(a, 1, 'Payment status'), 'Not paid')
})

await test('a payment belongs to one registration only (no sharing, no replay)', () => {
  const a = mk(); const t1 = reg(a, 'one@example.com', 'Asha Rao').token, t2 = reg(a, 'two@example.com', 'Ravi Kumar').token
  const o1 = order(a, t1).orderId, o2 = order(a, t2).orderId
  const p1 = a.rzp.pay(o1); assert.equal(verify(a, t1, o1, p1).ok, true)
  assert.equal(verify(a, t2, o1, p1).code, 'order_mismatch')                                   // someone else's order
  assert.equal(verify(a, t2, o2, { paymentId: p1.paymentId, signature: a.rzp.sign(o2, p1.paymentId) }).ok, false) // replayed payment id
  assert.equal(cell(a, 2, 'Payment status'), 'Not paid')
})

await test('an authorized payment is captured automatically', () => {
  const a = mk(); const { token } = reg(a); const o = order(a, token).orderId
  const pay = a.rzp.pay(o, { status: 'authorized' })
  assert.equal(verify(a, token, o, pay).ok, true); assert.equal(a.rzp.payments.get(pay.paymentId).status, 'captured')
})

await test('"Check payment status" recovers a payment when the student closed the page', () => {
  const a = mk(); const t1 = reg(a, 'c1@example.com', 'Asha Rao').token, t2 = reg(a, 'c2@example.com', 'Ravi Kumar').token
  order(a, t1); const o2 = order(a, t2).orderId
  assert.equal(a.call({ action: 'checkPayment', token: t1 }).payment.status, 'Not paid')   // order made, nothing paid
  a.rzp.pay(o2)                                                                             // paid on Razorpay, the browser never reported back
  const c = a.call({ action: 'checkPayment', token: t2 })
  assert.equal(c.payment.status, 'Paid'); assert.equal(cell(a, 2, 'Payment status'), 'Paid'); assert.equal(cell(a, 1, 'Payment status'), 'Not paid')
  assert.equal(a.call({ action: 'checkPayment', token: t2 }).payment.status, 'Paid')
})

await test('reconcileAllPayments confirms payments made without the page open', () => {
  const a = mk(); const t1 = reg(a, 'r1@example.com', 'Asha Rao').token, t2 = reg(a, 'r2@example.com', 'Ravi Kumar').token
  const o1 = order(a, t1).orderId; order(a, t2); a.rzp.pay(o1)
  assert.equal(a.run('reconcileAllPayments'), 1)
  assert.equal(cell(a, 1, 'Payment status'), 'Paid'); assert.equal(cell(a, 2, 'Payment status'), 'Not paid')
})

await test('order creation is rate limited and Razorpay outages give a clean error', () => {
  const a = mk(); const { token } = reg(a)
  for (let i = 0; i < 10; i++) { assert.equal(order(a, token).ok, true); a.rzp.orders.clear() }   // forces a new order each time
  assert.equal(order(a, token).code, 'too_many')
  const b = mk(); const t = reg(b).token; b.props.set('RAZORPAY_KEY_SECRET', 'wrong_secret_value_123'); assert.equal(order(b, t).code, 'payment_unavailable')
})

await test('admin can mark a manual payment; the audit log holds no personal data', () => {
  const a = mk(); const { token } = reg(a, 'audit.user@example.com', 'Audit Person'); const o = order(a, token).orderId
  verify(a, token, o, a.rzp.pay(o))
  const log = a.audit(); const events = log.map((r) => r[2])
  for (const e of ['registered', 'order_created', 'payment_verified']) assert.ok(events.includes(e), e)
  const text = JSON.stringify(log); assert.ok(!/audit\.user|Audit Person|@/.test(text) && !text.includes(a.rzp.secret))
  const b = mk(); reg(b); b.ctx.applyPaymentApproved_(b.sheet(), 2, 'Manual (admin)', 999, 'manual')
  assert.equal(cell(b, 1, 'Payment status'), 'Paid'); assert.equal(cell(b, 1, 'Verification method'), 'Manual (admin)')
})

await test('a flood of registrations is capped (60 per hour)', () => {
  const a = mk()
  for (let i = 0; i < 60; i++) assert.equal(a.call({ ...good, email: `bulk${i}@example.com` }).ok, true)
  assert.equal(a.call({ ...good, email: 'bulk61@example.com' }).code, 'busy')
})

console.log(`\n${passed} checks passed`)
