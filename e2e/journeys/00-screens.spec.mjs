// Every screen for every role, on a computer and a phone, in a shop with real work in it; and every public page.
import { test, expect, watch, guard } from '../lib/test.mjs'
import { crawl, broken, APP, PUBLIC } from '../lib/crawl.mjs'
import { signIn } from '../lib/ui.mjs'
import { busyShop } from '../lib/shop.mjs'
let o
test.beforeAll(async () => { o = await busyShop() })
for (const who of ['owner', 'manager', 'cashier', 'owner-phone', 'cashier-phone', 'visitor', 'visitor-phone']) test(`every screen as ${who}`, async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'ar-SA', timezoneId: 'Asia/Riyadh', ...(who.endsWith('phone') ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {}) }); await guard(ctx); const page = watch(await ctx.newPage()), role = who.split('-')[0]
  if (role !== 'visitor') await signIn(page, role === 'owner' ? o.owner : o.staff[role])
  const pass = (await o.c.get(`members/${o.member.id}`)).accounts[0].passPath
  const rows = await crawl(page, who, role === 'visitor' ? [...PUBLIC, o.join, new URL(o.gift.url).pathname, pass] : [...APP, `/app/members/${o.member.id}`]); await ctx.close()
  expect(broken(rows)).toEqual([])
})
