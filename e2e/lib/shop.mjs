// The people of a shop with a loyalty program, and quick ways to act as them.
import { randomBytes, randomInt } from 'node:crypto'
import pg from 'pg'
import { DB, URL_APP } from '../stack/env.mjs'
export const stamp = () => Date.now().toString(36) + randomBytes(2).toString('hex')
export const key = () => `k-${crypto.randomUUID()}`
export const phone = () => `05${String(randomInt(1e8)).padStart(8, '0')}`
export const db = async (sql, args) => { const c = new pg.Client({ connectionString: DB }); await c.connect(); try { return (await c.query(sql, args)).rows } finally { await c.end() } }
export function client() {
  let cookie = ''
  const call = async (method, p, body) => {
    const r = await fetch(`${URL_APP}/api/${p}`, { method, headers: { Origin: URL_APP, 'idempotency-key': body?.__key ?? key(), ...(method !== 'GET' ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: method === 'GET' ? undefined : JSON.stringify({ ...body, __key: undefined }) })
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0]
    const t = await r.text(); let d; try { d = JSON.parse(t) } catch { d = t }
    if (!r.ok) throw Object.assign(new Error(`${method} ${p} -> ${r.status} ${JSON.stringify(d).slice(0, 200)}`), { status: r.status, code: d?.error })
    return d
  }
  return { get: (p) => call('GET', p), post: (p, b = {}) => call('POST', p, b), patch: (p, b) => call('PATCH', p, b), put: (p, b) => call('PUT', p, b), del: (p) => call('DELETE', p, {}), login: (w) => call('POST', 'auth/login', { email: w.email, password: w.password }) }
}
export async function shop(name = 'مقهى') {
  const s = stamp(), owner = { email: `owner-${s}@shop.test`, password: `Loyal-${s}-owner` }, c = client()
  await c.post('auth/register', { name: 'سارة صاحبة المقهى', businessName: `${name} ${s}`, ...owner }); return { s, owner, c, name: `${name} ${s}` }
}
export async function hire(o, role) {
  const w = { name: { manager: 'ماجد المدير', cashier: 'فهد الكاشير', marketer: 'هند التسويق', viewer: 'نوف المشاهدة' }[role] ?? role, email: `${role}-${stamp()}@shop.test`, password: `Loyal-${o.s}-${role}` }
  await o.c.post('staff', { ...w, role }); const c = client(); await c.login(w); return { ...w, c }
}
export async function program(o, type = 'points', config, name) {
  const p = await o.c.post('programs', { name: name ?? (type === 'points' ? 'نقاط المقهى' : 'بطاقة القهوة'), type, config: config ?? (type === 'points' ? { pointsPerUnit: 1, unitMinor: 100, minPurchaseMinor: 0 } : { stampsPerVisit: 1, stampsRequired: 6, minPurchaseMinor: 0 }) })
  await o.c.patch(`programs/${p.id}`, { status: 'active', selfEnroll: true }); return p
}
export const member = (o, more = {}) => o.c.post('members', { phone: phone(), name: 'نورة العميلة', marketingConsent: true, ...more })
/** A shop in the middle of its work, for looking at every screen. */
export async function busyShop() {
  const o = await shop('مقهى مزدحم'); o.staff = { manager: await hire(o, 'manager'), cashier: await hire(o, 'cashier') }
  const pts = await program(o), st = await program(o, 'stamps'); await o.c.post(`programs/${pts.id}/rewards`, { name: 'قهوة مجانية', kind: 'item', cost: 50 }).catch((e) => console.log('reward:', e.message))
  for (let i = 0; i < 4; i++) { const m = await member(o, { name: ['نورة', 'عبدالله', 'ريم', 'Khalid'][i] }); o.member ??= m; for (const a of [1800, 14550]) { await o.c.post('ledger/earn', { programId: pts.id, memberId: m.id, purchaseMinor: a }); await o.c.post('ledger/earn', { programId: st.id, memberId: m.id, purchaseMinor: a }) } }
  const g = await o.c.post('gift-cards', { amountMinor: 10000, recipientName: 'ليلى' }); o.gift = g; o.join = `/join/${(await o.c.get('auth/me')).tenant.slug}/${pts.id}`; return o
}
