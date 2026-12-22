// Playwright test with the rules every journey lives by: the browser talks to this machine only, and page errors,
// console errors and refused API calls are collected in `page.seen`.
import { test as base, expect } from '@playwright/test'
export { expect }
const LOCAL = /^(localhost|127\.0\.0\.1|[\w-]+\.localhost)$/
export function watch(page) {
  const seen = []; page.seen = seen
  const add = (kind, text, body) => { if (!seen.some((s) => s.kind === kind && s.text === text)) seen.push({ kind, text, body, url: page.url() }) }
  page.on('pageerror', (e) => add('page-error', String(e.message).slice(0, 300)))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|ERR_BLOCKED/.test(m.text())) add('console-error', m.text().slice(0, 300)) })
  page.on('response', async (r) => { const u = new URL(r.url()); if (r.status() < 400 || !LOCAL.test(u.hostname)) return; const body = await r.text().catch(() => ''); add(r.status() >= 500 ? 'server-error' : 'http-4xx', `${r.request().method()} ${u.pathname} -> ${r.status()}`, body.slice(0, 200)) })
  return page
}
// Map pictures come from OpenStreetMap: a blank picture stands in for them, so the map behaves as it does when they load.
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
export const guard = (context) => context.route(/^https?:\/\//, (route) => /tile\.openstreetmap\.org$/.test(new URL(route.request().url()).hostname) ? route.fulfill({ contentType: 'image/png', body: TILE }) : LOCAL.test(new URL(route.request().url()).hostname) ? route.fallback() : route.abort('blockedbyclient'))
export const test = base.extend({
  context: async ({ context }, use) => { await guard(context); await use(context) },
  page: async ({ page }, use) => { watch(page); await use(page); expect.soft(page.seen.filter((s) => ['page-error', 'server-error'].includes(s.kind)), 'no page error and no server error during the journey').toEqual([]) },
})
/** A defect already in findings/: expected to fail while open. When it is fixed Playwright reports it, and the mark is removed. */
export const known = (id) => { base.info().annotations.push({ type: 'finding', description: id }); base.fail(true, id) }
