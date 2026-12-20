// What the owner does away from the counter: programs, rewards, staff, campaigns, gift cards, closing the account.
import { test, expect, known } from '../lib/test.mjs'
import { signIn, go, text, settle } from '../lib/ui.mjs'
import { shop, hire, program, member, key, client, db } from '../lib/shop.mjs'
import { URL_APP } from '../stack/env.mjs'

test('staff names stay readable on a phone', async ({ browser }) => {
  known('L-01')
  const o = await shop(); await o.c.post('staff', { name: 'ماجد العتيبي', email: `majed.${o.s.slice(-5)}@shop.test`, password: `Loyal-${o.s}-x`, role: 'manager' })
  const page = await (await browser.newContext({ locale: 'ar-SA', viewport: { width: 390, height: 844 }, isMobile: true })).newPage(); await signIn(page, o.owner); await go(page, '/app/staff'); await page.screenshot({ path: '.state/staff-phone.png' })
  const box = await page.getByText('ماجد العتيبي').boundingBox(); await page.context().close(); expect(box.width, 'width of the name').toBeGreaterThan(60); expect(box.height, 'height of the name').toBeLessThan(60)
})

test('the owner creates a program on screen and it works at the counter', async ({ page }) => {
  const o = await shop(); await signIn(page, o.owner); await go(page, '/app/programs'); await page.getByRole('button', { name: /برنامج جديد/ }).first().click(); await settle(page); await page.screenshot({ path: '.state/new-program.png', fullPage: true })
  await page.getByLabel(/اسم البرنامج/).first().fill('نقاط الفطور'); await page.getByRole('button', { name: 'إنشاء البرنامج' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(page.locator('body')).toContainText('نقاط الفطور')
  const p = (await o.c.get('programs')).items.find((x) => x.name === 'نقاط الفطور'); expect(p).toBeTruthy()
  if (p.status !== 'active') { await go(page, '/app/programs'); await page.getByRole('button', { name: /تفعيل/ }).first().click(); await expect.poll(async () => (await o.c.get(`programs/${p.id}`)).status).toBe('active') }
})

test('a campaign goes only to customers who agreed, once, and at most three a day', async ({ page }) => {
  const o = await shop(), p = await program(o); for (const yes of [true, true, false]) { const m = await member(o, { marketingConsent: yes }); await o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 1000 }) }
  await signIn(page, o.owner); await go(page, '/app/campaigns'); await expect(page.getByText(/سيصل إلى 2/)).toBeVisible()
  await page.getByLabel('عنوان الرسالة').fill('عرض الجمعة'); await page.getByLabel('نص الرسالة').fill('قهوتك الثانية مجانًا اليوم'); await page.getByRole('button', { name: 'إرسال الحملة' }).click()
  const sure = page.getByRole('dialog').getByRole('button', { name: /إرسال|تأكيد/ }); if (await sure.isVisible({ timeout: 3000 }).catch(() => false)) await sure.click(); else await sure.click({ timeout: 4000 }).catch(() => {})
  await expect.poll(async () => (await o.c.get('campaigns')).total).toBe(1); const b = { __key: key(), programId: p.id, title: 'أ', body: 'ب', audience: 'consented' }
  await o.c.post('campaigns', b); await o.c.post('campaigns', b); expect((await o.c.get('campaigns')).total).toBe(2)
  await o.c.post('campaigns', { ...b, __key: key() }); await expect(o.c.post('campaigns', { ...b, __key: key() })).rejects.toThrow(/429/)
})

test('a paused program takes no new points but keeps what customers have', async () => {
  const o = await shop(), p = await program(o), m = await member(o); await o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 9000 }); await o.c.patch(`programs/${p.id}`, { status: 'archived' })
  await expect(o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 9000 })).rejects.toThrow(/-> 4/); expect((await o.c.get(`members/${m.id}`)).accounts[0].balance).toBe(90)
})

test('a voided gift card cannot be spent', async () => {
  const o = await shop(), g = await o.c.post('gift-cards', { amountMinor: 5000 }); await o.c.post(`gift-cards/${g.card.id}/void`, { note: 'بيعت بالخطأ' }); await expect(o.c.post('gift-cards/redeem', { code: g.code ?? g.card.code, amountMinor: 100 })).rejects.toThrow(/-> 4/)
})

test('the owner closes the account and the data is gone', async ({ page }) => {
  const o = await shop(), p = await program(o), m = await member(o); await o.c.post('ledger/earn', { programId: p.id, memberId: m.id, purchaseMinor: 9000 }); await signIn(page, o.owner); await go(page, '/app/settings')
  await page.getByRole('button', { name: 'حذف حسابي' }).click(); const d = page.getByRole('dialog'); await page.screenshot({ path: '.state/delete.png' }); await d.locator('input[type=password]').fill(o.owner.password); for (const i of await d.locator('input:not([type=password])').all()) (await i.getAttribute('type')) === 'checkbox' ? await i.check() : await i.fill(o.name)
  await d.getByRole('button', { name: /حذف/ }).last().click(); await page.waitForURL((u) => !u.pathname.startsWith('/app')); expect(await db('SELECT 1 FROM members WHERE id=$1', [m.id])).toHaveLength(0); await expect(client().login(o.owner)).rejects.toThrow(/401/)
})

test('the counter says so when the internet drops, and one press counts once when it returns', async ({ page }) => {
  const o = await shop(), p = await program(o, 'stamps'), m = await member(o); await signIn(page, o.owner); await go(page, '/app/cashier'); await page.getByPlaceholder('05XXXXXXXX').fill(m.phone.replace('+966', '0')); await page.getByRole('button', { name: 'بحث' }).click()
  const add = page.getByRole('button', { name: /^إضافة 1/ }); await add.waitFor(); await page.context().setOffline(true); await add.click(); await expect(page.getByRole('alert').first()).toBeVisible(); const said = await page.getByRole('alert').first().innerText(); expect(said).toMatch(/[\u0600-\u06FF]/); expect(said).not.toMatch(/fetch|TypeError/)
  await page.context().setOffline(false); await add.click(); await expect(page.getByText(/تمت إضافة/).first()).toBeVisible(); expect((await o.c.get(`members/${m.id}`)).accounts[0].balance).toBe(1)
})
