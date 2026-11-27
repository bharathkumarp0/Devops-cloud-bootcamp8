// Local stand-in for the Google Apps Script endpoint, for development only.
// It runs the real apps-script/Code.gs against an in-memory "sheet" (data is lost on restart).
//
//   npm run demo:api                      -> http://localhost:8787
//   LOCAL_DEMO_VIDEO_URL=https://... npm run demo:api
//
// Then run the site with:  VITE_DEMO_API_URL=http://localhost:8787 npm run dev
import http from 'node:http'
import { createApi } from './apps-script-harness.mjs'

const port = Number(process.env.PORT || 8787)
const api = createApi({ videoUrl: process.env.LOCAL_DEMO_VIDEO_URL || '' })
const url = (u) => new URL(u, 'http://x')

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end() }

  if (req.method === 'GET' && req.url === '/__rows') { // local debugging only: shows what would be in the sheet
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' })
    return res.end(JSON.stringify(api.sheet().rows, null, 2))
  }

  // Local debugging only. Acts like the instructor editing the sheet, e.g.
  //   /__set?email=asha@example.com&Payment%20status=Paid&Amount%20paid%20(INR)=999
  //   /__set?email=asha@example.com&Certificate%20status=Issued
  if (req.method === 'GET' && req.url.startsWith('/__set')) {
    const q = url(req.url).searchParams, rows = api.sheet().rows, head = rows[0]
    const r = rows.findIndex((row, i) => i > 0 && String(row[head.indexOf('Email')]).toLowerCase() === String(q.get('email')).toLowerCase())
    if (r < 0) { res.writeHead(404, cors); return res.end('no such email') }
    for (const [k, v] of q.entries()) if (k !== 'email' && head.includes(k)) rows[r][head.indexOf(k)] = v
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true }))
  }
  // Pretend the customer completed a Razorpay payment (local testing only):  /__rzp_pay?order=order_xxx
  if (req.method === 'GET' && req.url.startsWith('/__rzp_pay')) {
    const order = url(req.url).searchParams.get('order')
    if (!api.rzp.orders.has(order)) { res.writeHead(404, cors); return res.end('no such order') }
    const r = api.rzp.pay(order)
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ payment_id: r.paymentId, signature: r.signature }))
  }
  if (req.method === 'GET' && req.url === '/__outbox') {
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify(api.outbox))
  }

  if (req.method === 'POST') {
    let data = ''
    req.on('data', (c) => { data += c; if (data.length > 20000) req.destroy() })
    req.on('end', () => {
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' })
      res.end(api.doPostRaw(data))
    })
    return
  }

  res.writeHead(200, { ...cors, 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ ok: true, service: 'local-demo-api' }))
}).listen(port, () => console.log(`Local demo API (in-memory, NOT Google) on http://localhost:${port}`))
