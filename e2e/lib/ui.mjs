import { expect } from './test.mjs'
import { URL_APP } from '../stack/env.mjs'
export const settle = (page) => page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {})
export async function signIn(page, who) {
  await page.goto(`${URL_APP}/login`); await page.locator('input[type=email]').fill(who.email); await page.locator('input[type=password]').fill(who.password)
  await page.locator('form button[type=submit]').first().click(); await page.waitForURL(/\/app/); await settle(page)
}
export async function go(page, p) { await page.goto(`${URL_APP}${p}`); await settle(page) }
export const text = (page) => page.locator('body').innerText()
