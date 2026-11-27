import { DEMO } from '../config'

const SESSION_KEY = 'bootcamp_admin_session'
const str = (v: unknown) => typeof v === 'string' ? v : ''
async function call(body: Record<string, unknown>) {
  if (!DEMO.apiUrl) return { ok: false as const, error: 'Admin service is not configured.' }
  try {
    const r = await fetch(DEMO.apiUrl, { method: 'POST', redirect: 'follow', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
    const d = await r.json()
    return d && typeof d === 'object' ? d as Record<string, unknown> : { ok: false, error: 'Unexpected server response.' }
  } catch { return { ok: false, error: 'Could not reach the server. Check your connection.' } }
}
export const getAdminToken = () => { try { return sessionStorage.getItem(SESSION_KEY) } catch { return null } }
export const saveAdminToken = (v: string) => { try { sessionStorage.setItem(SESSION_KEY, v) } catch { /* session storage unavailable */ } }
export const clearAdminToken = () => { try { sessionStorage.removeItem(SESSION_KEY) } catch { /* ignore */ } }
export async function requestAdminOtp(email: string) { return call({ action: 'adminRequestOtp', email: email.trim().toLowerCase() }) }
export async function verifyAdminOtp(email: string, code: string) {
  const r = await call({ action: 'adminVerifyOtp', email: email.trim().toLowerCase(), code: code.trim() })
  if (r.ok === true && str(r.token)) saveAdminToken(str(r.token))
  return r
}
export async function adminDashboard() { return call({ action: 'adminDashboard', adminToken: getAdminToken() }) }
export async function adminStudents(q = '', status = 'all', page = 1) { return call({ action: 'adminStudents', adminToken: getAdminToken(), q, status, page, pageSize: 20 }) }
export async function adminUpdate(registrationId: string, changes: Record<string, string>) { return call({ action: 'adminUpdateStudent', adminToken: getAdminToken(), registrationId, changes }) }
