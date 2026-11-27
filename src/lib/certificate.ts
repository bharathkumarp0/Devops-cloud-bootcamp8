import { COURSE } from '../config'

export type CertificateData = { name: string; certificateId: string; issuedOn: string }
const W = 2480, H = 1754 // A4 landscape at 300 dpi
const NAVY = '#102A56', BLUE = '#1769C2', CYAN = '#38BDF8', INK = '#172B4D', MUTED = '#64748B'

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []; let line = ''
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word } else line = test
  }
  if (line) lines.push(line)
  return lines
}
function prettyDate(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : iso
}

export async function renderCertificate(d: CertificateData): Promise<HTMLCanvasElement> {
  try { await Promise.all([document.fonts.load('700 100px Inter'), document.fonts.load('500 40px Inter'), document.fonts.load('400 40px Inter')]) } catch { /* system font fallback */ }
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  const font = (w: number, px: number) => `${w} ${px}px Inter, "Segoe UI", Arial, sans-serif`
  const spaced = (v: string) => { if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = v }
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#F4F9FF'; ctx.fillRect(90, 90, W - 180, H - 180)
  ctx.strokeStyle = NAVY; ctx.lineWidth = 22; ctx.strokeRect(60, 60, W - 120, H - 120)
  ctx.strokeStyle = CYAN; ctx.lineWidth = 5; ctx.strokeRect(120, 120, W - 240, H - 240)

  // simple mark + program name
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.roundRect(W / 2 - 55, 190, 110, 110, 24); ctx.fill()
  ctx.strokeStyle = CYAN; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(W / 2 - 14, 225); ctx.lineTo(W / 2 - 34, 245); ctx.lineTo(W / 2 - 14, 265)
  ctx.moveTo(W / 2 + 14, 225); ctx.lineTo(W / 2 + 34, 245); ctx.lineTo(W / 2 + 14, 265); ctx.stroke()

  ctx.fillStyle = BLUE; ctx.font = font(600, 40); spaced('10px'); ctx.fillText('DEVOPS & CLOUD ENGINEERING', W / 2, 375)
  ctx.fillStyle = NAVY; ctx.font = font(700, 120); spaced('6px'); ctx.fillText('CERTIFICATE OF COMPLETION', W / 2, 520)
  spaced('0px')
  ctx.fillStyle = MUTED; ctx.font = font(400, 46); ctx.fillText('This is to certify that', W / 2, 650)

  let size = 150; ctx.font = font(700, size)
  while (ctx.measureText(d.name).width > W - 500 && size > 70) { size -= 6; ctx.font = font(700, size) }
  ctx.fillStyle = NAVY; ctx.fillText(d.name, W / 2, 810)
  ctx.strokeStyle = CYAN; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W / 2 - 560, 850); ctx.lineTo(W / 2 + 560, 850); ctx.stroke()

  ctx.fillStyle = MUTED; ctx.font = font(400, 46); ctx.fillText('has successfully completed the live online training program', W / 2, 950)
  ctx.fillStyle = BLUE; ctx.font = font(700, 78); ctx.fillText(COURSE.name, W / 2, 1060)
  ctx.fillStyle = INK; ctx.font = font(400, 40)
  wrap(ctx, `A ${COURSE.duration} instructor-led, hands-on bootcamp covering ${COURSE.topics}.`, W - 700).forEach((l, i) => ctx.fillText(l, W / 2, 1150 + i * 58))

  // footer: date | id | trainer
  const y = 1500
  ctx.strokeStyle = MUTED; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(820, y); ctx.moveTo(W - 820, y); ctx.lineTo(W - 300, y); ctx.stroke()
  ctx.fillStyle = INK; ctx.font = font(600, 44); ctx.fillText(prettyDate(d.issuedOn), 560, y - 24)
  ctx.fillStyle = MUTED; ctx.font = font(400, 34); ctx.fillText('Date of issue', 560, y + 50)
  ctx.fillStyle = INK; ctx.font = font(600, 44); ctx.fillText(COURSE.trainer, W - 560, y - 24)
  ctx.fillStyle = MUTED; ctx.font = font(400, 34); ctx.fillText(`${COURSE.trainerTitle}`, W - 560, y + 50)
  ctx.fillStyle = NAVY; ctx.font = font(600, 36); spaced('2px'); ctx.fillText(`Certificate ID: ${d.certificateId}`, W / 2, y + 40)
  return c
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not create the file'))), type, q))

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
const slug = (s: string) => s.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'student'

/** One page, A4 landscape, the certificate image embedded as a JPEG. No library needed. */
function jpegToPdf(jpeg: Uint8Array, w: number, h: number): Blob {
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const offsets: number[] = []; let len = 0
  const push = (u: Uint8Array) => { parts.push(u); len += u.length }
  const text = (s: string) => push(enc.encode(s))
  const obj = (n: number, body: string) => { offsets[n] = len; text(`${n} 0 obj\n${body}\nendobj\n`) }
  text('%PDF-1.4\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>')
  const content = 'q 842 0 0 595 0 0 cm /Im0 Do Q'
  obj(4, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  offsets[5] = len
  text(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`)
  push(jpeg); text('\nendstream\nendobj\n')
  const xref = len
  text(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => String(offsets[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`)
  return new Blob(parts as BlobPart[], { type: 'application/pdf' })
}

export async function downloadCertificate(d: CertificateData, format: 'pdf' | 'png') {
  const canvas = await renderCertificate(d)
  const base = `Certificate-${slug(d.name)}`
  if (format === 'png') return save(await toBlob(canvas, 'image/png'), `${base}.png`)
  const jpeg = new Uint8Array(await (await toBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer())
  save(jpegToPdf(jpeg, W, H), `${base}.pdf`)
}
