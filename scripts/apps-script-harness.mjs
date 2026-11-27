// Runs apps-script/Code.gs unchanged inside Node, with in-memory stand-ins for the Google services.
// LOCAL TESTING ONLY. It is not Google, so it cannot prove your real deployment works.
import { readFileSync } from 'node:fs'
import { randomUUID, createHmac } from 'node:crypto'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))

function makeRange(sheet, r, c, nr, nc) {
  const api = {
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => sheet.cell(r + i, c + j))),
    getValue: () => sheet.cell(r, c),
    setValues: (vals) => { vals.forEach((row, i) => row.forEach((v, j) => sheet.set(r + i, c + j, v))); return proxy },
    setValue: (v) => { sheet.set(r, c, v); return proxy },
  }
  const proxy = new Proxy(api, {
    get: (t, k) => (k in t ? t[k] : () => proxy), // formatting calls (bold, colours, validation...) are no-ops
  })
  return proxy
}

function makeSheet() {
  const rows = []
  const sheet = {
    rows,
    cell: (r, c) => (rows[r - 1] && rows[r - 1][c - 1] !== undefined ? rows[r - 1][c - 1] : ''),
    set: (r, c, v) => { while (rows.length < r) rows.push([]); rows[r - 1][c - 1] = v },
    getLastRow: () => rows.length,
    getMaxRows: () => 1000,
    getRange: (r, c, nr = 1, nc = 1) => makeRange(sheet, r, c, nr, nc),
    setFrozenRows: () => {},
  }
  return sheet
}

const FORM_HTML = '<script>var FB_PUBLIC_LOAD_DATA_ = [null,[null,[[1,"Full Name",null,0,[[111,null,1]]],[2,"Email",null,0,[[222,null,1]]],[3,"Enter an active WhatsApp number. We will use this number",null,0,[[333,null,1]]],[4,"City",null,0,[[444,null,1]]],[5,"Graduation Year  ",null,0,[[555,null,1]]],[6,"College Name",null,0,[[666,null,1]]]]]];</script>'

export function createApi({ videoUrl = '', quiet = false, formHtml = FORM_HTML, razorpay = true } = {}) {
  const sheets = new Map()
  const props = new Map()
  const outbox = []
  const formPosts = []
  const cacheStore = new Map()
  let clockOffset = 0
  let formMode = 'ok' // ok | fail | throw | signin
  let mailMode = 'ok'
  if (videoUrl) props.set('DEMO_VIDEO_URL', videoUrl)
  const KEY_ID = 'rzp_test_AbCdEfGh12345', KEY_SECRET = 'test_secret_0123456789'
  if (razorpay) { props.set('RAZORPAY_KEY_ID', KEY_ID); props.set('RAZORPAY_KEY_SECRET', KEY_SECRET) }
  // ---- a small fake of the Razorpay API (orders and payments) ----
  const rz = { orders: new Map(), payments: new Map(), n: 0, calls: [] }
  const rzId = (prefix) => prefix + String(++rz.n).padStart(6, '0') + 'AbCdEf'
  const rzSign = (orderId, paymentId, secret = KEY_SECRET) => createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  const rzHandle = (url, opts) => {
    const path = url.replace('https://api.razorpay.com/v1', ''), method = (opts.method || 'get').toLowerCase()
    rz.calls.push(`${method} ${path}`)
    const auth = (opts.headers && opts.headers.Authorization) || ''
    if (auth !== 'Basic ' + Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')) return [401, { error: 'bad auth' }]
    const body = opts.payload ? JSON.parse(opts.payload) : {}
    let m
    if (method === 'post' && path === '/orders') { const o = { id: rzId('order_'), amount: body.amount, currency: body.currency, receipt: body.receipt, notes: body.notes, status: 'created' }; rz.orders.set(o.id, o); return [200, o] }
    if (method === 'get' && path.startsWith('/orders?')) return [200, { items: [...rz.orders.values()] }]
    if (method === 'get' && (m = /^\/orders\/([^/]+)\/payments$/.exec(path))) return [200, { items: [...rz.payments.values()].filter((p) => p.order_id === m[1]) }]
    if (method === 'get' && (m = /^\/orders\/([^/]+)$/.exec(path))) return rz.orders.has(m[1]) ? [200, rz.orders.get(m[1])] : [404, {}]
    if (method === 'get' && (m = /^\/payments\/([^/]+)$/.exec(path))) return rz.payments.has(m[1]) ? [200, rz.payments.get(m[1])] : [404, {}]
    if (method === 'post' && (m = /^\/payments\/([^/]+)\/capture$/.exec(path))) { const p = rz.payments.get(m[1]); if (!p || p.status !== 'authorized' || body.amount !== p.amount) return [400, {}]; p.status = 'captured'; return [200, p] }
    return [404, {}]
  }

  const toBuf = (x) => (typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map((b) => b & 255)))
  const sandbox = {
    console,
    Date,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: (n) => sheets.get(n) || null,
        insertSheet: (n) => { const s = makeSheet(); sheets.set(n, s); return s },
      }),
      newDataValidation: () => { const b = new Proxy({}, { get: (_, k) => (k === 'build' ? () => ({}) : () => b) }); return b },
      flush: () => {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (props.has(k) ? props.get(k) : null),
        setProperty: (k, v) => { props.set(k, String(v)) },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => { const e = cacheStore.get(k); if (!e) return null; if (e.exp <= Date.now() + clockOffset) { cacheStore.delete(k); return null } return e.v },
        put: (k, v, sec = 600) => { cacheStore.set(k, { v: String(v), exp: Date.now() + clockOffset + sec * 1000 }) },
        remove: (k) => { cacheStore.delete(k) },
      }),
    },
    MailApp: {
      getRemainingDailyQuota: () => 100,
      sendEmail: (m) => {
        if (mailMode === 'throw') throw new Error('Authorization is required to perform that action.')
        outbox.push(m)
        if (!quiet) console.log(`\n[local email -> ${m.to}] ${m.subject}\n${m.body}\n`)
      },
    },
    UrlFetchApp: {
      fetch: (url, opts = {}) => {
        if (String(url).startsWith('https://api.razorpay.com')) { const [code, data] = rzHandle(String(url), opts); return { getResponseCode: () => code, getContentText: () => JSON.stringify(data) } }
        if (formMode === 'throw') throw new Error('network down')
        if (String(url).includes('/viewform')) return { getResponseCode: () => 200, getContentText: () => formHtml }
        if (formMode === 'ok') formPosts.push({ url, payload: opts.payload }) // only accepted submissions are recorded
        if (formMode === 'signin') return { getResponseCode: () => 302, getHeaders: () => ({ Location: 'https://accounts.google.com/ServiceLogin?x=1' }), getContentText: () => '' }
        return formMode === 'ok'
          ? { getResponseCode: () => 200, getContentText: () => '<div class="freebirdFormviewerViewResponseConfirmationMessage">Your response has been recorded.</div>' }
          : { getResponseCode: () => 500, getContentText: () => 'error' }
      },
    },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' },
    Logger: { log: () => {} },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({ text, setMimeType() { return this }, getContent() { return this.text } }),
    },
    Utilities: {
      getUuid: () => randomUUID(),
      computeHmacSha256Signature: (data, key) => [...createHmac('sha256', key).update(data).digest()].map((b) => (b > 127 ? b - 256 : b)),
      base64EncodeWebSafe: (x) => toBuf(x).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      formatDate: (d) => d.toISOString().slice(0, 19).replace('T', ' '),
      base64Encode: (str) => Buffer.from(str).toString('base64'),
      parseDate: (str) => new Date(String(str).replace(' ', 'T') + 'Z'),
      base64DecodeWebSafe: (str) => [...Buffer.from(str, 'base64url')],
      newBlob: (bytes) => ({ getDataAsString: () => Buffer.from(bytes.map((b) => b & 255)).toString('utf8') }),
    },
  }
  const ctx = vm.createContext(sandbox)
  vm.runInContext(readFileSync(join(here, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' })
  ctx.setup()

  const clock = (ms) => { clockOffset += ms }
  return {
    props, outbox, formPosts,
    rzp: {
      orders: rz.orders, payments: rz.payments, calls: rz.calls, keyId: KEY_ID, secret: KEY_SECRET, sign: rzSign,
      /** The customer pays on Razorpay's side. Returns the ids the browser would receive. */
      pay: (orderId, { status = 'captured', amount, currency = 'INR' } = {}) => {
        const o = rz.orders.get(orderId); const id = rzId('pay_')
        rz.payments.set(id, { id, order_id: orderId, amount: amount ?? o.amount, currency, status })
        return { paymentId: id, signature: rzSign(orderId, id) }
      },
    },
    ctx, advance: clock, setFormMode: (m) => { formMode = m }, setMailMode: (m) => { mailMode = m }, run: (fn) => ctx[fn](),
    headers: () => sheets.get('Demo Registrations').rows[0],
    sheet: () => sheets.get('Demo Registrations'),
    audit: () => (sheets.get('Audit Log') ? sheets.get('Audit Log').rows.slice(1) : []),
    call(body) {
      const raw = typeof body === 'string' ? body : JSON.stringify(body)
      return JSON.parse(ctx.doPost({ postData: { contents: raw } }).getContent())
    },
    doGetRaw: () => ctx.doGet().getContent(),
    doPostRaw: (raw) => ctx.doPost({ postData: { contents: raw } }).getContent(),
  }
}
