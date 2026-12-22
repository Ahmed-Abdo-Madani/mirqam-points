// A shop's day with loyalty: the owner sets it up, customers join from a poster, the cashier adds and redeems, and every balance agrees.
import { test, expect } from '../lib/test.mjs'
import { signIn, go, text, settle } from '../lib/ui.mjs'
import { shop, hire, program, member, phone, client, key, db, stamp } from '../lib/shop.mjs'
import { URL_APP } from '../stack/env.mjs'
import { passJsonFrom } from '../../tests/http/harness.mjs'
const lookup = async (page, v) => { await go(page, '/app/cashier'); await page.getByPlaceholder('05XXXXXXXX').fill(v); await page.getByRole('button', { name: 'بحث' }).click() }
const balance = async (o, id, programId) => (await o.c.get(`members/${id}`)).accounts.find((a) => a.program.id === programId)?.balance ?? 0

test('a new owner signs up and reaches a working home page', async ({ page }) => {
  const s = stamp(); await page.goto(`${URL_APP}/register`)
  for (const [l, v] of [[/متجر|المنشأة|النشاط/, `مخبز ${s}`], [/اسمك|الاسم/, 'سلمان'], [/البريد/, `new-${s}@shop.test`], [/كلمة المرور/, `Loyal-${s}-first`]]) await page.getByLabel(l).first().fill(v)
  for (const c of await page.locator('form input[type=checkbox]').all()) await c.check()
  await page.locator('form button[type=submit]').click(); await page.waitForURL(/\/app/); await settle(page); const t = await text(page); expect(t).toContain(`مخبز ${s}`); expect(t).not.toMatch(/undefined|NaN/)
})

test('a customer joins from the poster, buys, and takes a free coffee; the balance is right everywhere', async ({ page, browser }) => {
  const o = await shop(), w = await hire(o, 'cashier'), p = await program(o), slug = (await o.c.get('auth/me')).tenant.slug, ph = phone()
  const reward = await o.c.post(`programs/${p.id}/rewards`, { name: 'قهوة مجانية', kind: 'item', cost: 50 }); expect(reward).toBeTruthy()
  const phoneCtx = await browser.newContext({ locale: 'ar-SA', viewport: { width: 390, height: 844 }, isMobile: true }), me = await phoneCtx.newPage()
  await test.step('the customer joins on their phone', async () => {
    await me.goto(`${URL_APP}/join/${slug}/${p.id}`); await me.getByPlaceholder('05XXXXXXXX').fill(ph); await me.getByLabel(/الاسم/).fill('ريم'); await me.locator('input[type=checkbox]').nth(1).check(); await me.locator('form button[type=submit]').click()
    await me.waitForURL(/\/p\//); await settle(me); await expect(me.locator('body')).toContainText(p.name)
  })
  await signIn(page, w)
  await test.step('the cashier adds a 63.50 purchase', async () => {
    await lookup(page, ph); await page.getByPlaceholder('0.00').fill('63.5'); await page.getByRole('button', { name: /إضافة .*63/ }).click(); await expect(page.getByText(/تمت إضافة/).first()).toBeVisible()
  })
  await test.step('and redeems the coffee', async () => {
    await page.getByRole('button', { name: /نفس العميل|العميل نفسه|عملية أخرى|متابعة/ }).first().click(); await page.getByRole('tab', { name: 'استبدال' }).click(); await page.getByText('قهوة مجانية').first().click(); await page.getByRole('button', { name: /استبدال .*قهوة مجانية/ }).last().click(); await expect(page.getByText(/تم استبدال/).first()).toBeVisible()
  })
  const id = (await o.c.get(`members/lookup?phone=${encodeURIComponent(ph)}`)).id
  expect(await balance(o, id, p.id)).toBe(13); await me.reload(); await settle(me); expect(await text(me), 'the customer card').toMatch(/(^|\D)13(\D|$)/); await phoneCtx.close()
})

test('an unknown number at the counter is enrolled without leaving the till', async ({ page }) => {
  const o = await shop(), p = await program(o, 'stamps'), w = await hire(o, 'cashier'), ph = phone(); await signIn(page, w); await lookup(page, ph)
  await page.getByLabel(/الاسم/).first().fill('خالد'); await page.getByRole('button', { name: 'تسجيل العميل والمتابعة' }).click(); await page.getByRole('button', { name: /^إضافة 1/ }).click(); await expect(page.getByText(/تمت إضافة/).first()).toBeVisible()
  expect(await balance(o, (await o.c.get(`members/lookup?phone=${encodeURIComponent(ph)}`)).id, p.id)).toBe(1)
})

test('a double press, a slow network or two tills never count twice or go below zero', async () => {
  const o = await shop(), p = await program(o), m = await member(o), k = key(), earn = () => o.c.post('ledger/earn', { __key: k, programId: p.id, memberId: m.id, purchaseMinor: 10000 })
  await Promise.all([earn(), earn(), earn()]); expect(await balance(o, m.id, p.id)).toBe(100)
  const a = await hire(o, 'cashier'), take = (c) => c.post('ledger/redeem', { programId: p.id, memberId: m.id, points: 80 }), r = await Promise.allSettled([take(o.c), take(a.c), take(o.c)])
  expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1); expect(await balance(o, m.id, p.id)).toBe(20)
})

test('a wrong purchase is undone by a manager, not by the cashier', async () => {
  const o = await shop(), p = await program(o), m = await member(o), a = await hire(o, 'cashier'), mg = await hire(o, 'manager'), e = await a.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 5000 })
  await expect(a.c.post('ledger/void', { entryId: e.entry.id, note: 'خطأ' })).rejects.toThrow(/403/); await mg.c.post('ledger/void', { entryId: e.entry.id, note: 'خطأ' }); expect(await balance(o, m.id, p.id)).toBe(0)
})

test('a gift card: opened by the receiver, spent in two visits at the counter, never overspent', async ({ page, browser }) => {
  const o = await shop(), w = await hire(o, 'cashier'), g = await o.c.post('gift-cards', { amountMinor: 10000, recipientName: 'ليلى', message: 'كل عام وأنت بخير' })
  const me = await (await browser.newContext({ locale: 'ar-SA', viewport: { width: 390, height: 844 }, isMobile: true })).newPage(); await me.goto(g.url); await settle(me); const t = await text(me); expect(t).toContain('ليلى'); expect(t).toMatch(/100/)
  const code = g.code ?? g.card.code; expect(code, 'the shop can read the code').toBeTruthy(); await signIn(page, w)
  for (const [amount, left] of [['40', 60], ['60', 0]]) { await lookup(page, code); await page.getByPlaceholder('0.00').fill(amount); await page.locator('form button[type=submit]').click(); await expect(page.getByText('العميل التالي')).toBeVisible(); expect(await text(page)).toMatch(new RegExp(`(^|\\D)${left}(\\.00)?`)) }
  await expect(o.c.post('gift-cards/redeem', { code, amountMinor: 100 })).rejects.toThrow(/-> 4/); await me.context().close()
})

test('shops never see each other, and a dismissed cashier is out at once', async () => {
  const a = await shop('أ'), b = await shop('ب'), p = await program(a), m = await member(a), w = await hire(a, 'cashier')
  expect((await b.c.get('members')).items).toHaveLength(0); await expect(b.c.get(`members/${m.id}`)).rejects.toThrow(/404/); await expect(b.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 1000 })).rejects.toThrow(/404/)
  await expect(w.c.get('staff')).rejects.toThrow(/403/); await expect(w.c.get('billing')).rejects.toThrow(/403/)
  const u = (await a.c.get('staff')).items.find((x) => x.email === w.email); await a.c.del(`staff/${u.userId ?? u.id}`); await expect(w.c.get('members')).rejects.toThrow(/401/); await expect(client().login(w)).rejects.toThrow(/401|403/)
})

test('when the free days end, the owner is told and led to the plans, and customers keep their cards', async ({ page, browser }) => {
  const o = await shop(), p = await program(o), m = await member(o); await o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 5000 }); const pass = (await o.c.get(`members/${m.id}`)).accounts[0].passPath, id = (await o.c.get('auth/me')).tenant.id
  await db("UPDATE tenants SET created_at = now() - interval '60 days' WHERE id=$1", [id]); await expect(o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 5000 })).rejects.toThrow(/-> 40[23]/)
  await signIn(page, o.owner); expect(await text(page)).toMatch(/انته|اشتر/); await page.screenshot({ path: '.state/expired.png', fullPage: true })
  const v = await (await browser.newContext({ locale: 'ar-SA' })).newPage(); await v.goto(URL_APP + pass); await settle(v); expect(await text(v)).toContain(p.name); await v.context().close()
})

test('the Apple Wallet card carries the right balance, and changes after the next purchase', async () => {
  const o = await shop(), p = await program(o), m = await member(o), first = await o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 100 }), path = (await o.c.get(`members/${m.id}`)).accounts[0].passPath, read = async () => { const r = await fetch(`${URL_APP}/api/public/pass/${path.split('/').pop()}/apple.pkpass`); expect(r.headers.get('content-type')).toContain('vnd.apple.pkpass'); return passJsonFrom(Buffer.from(await r.arrayBuffer())) }
  for (const [amount, points] of [[4000, '41'], [2500, '66']]) { await o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: amount }); const card = JSON.stringify(await read()); expect(card).toMatch(new RegExp(`"value":"?${points}"?[,}]`)); expect(card).toContain(o.name) }
  expect(first).toBeTruthy()
})
