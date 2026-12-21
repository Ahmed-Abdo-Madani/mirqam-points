// Opens every screen as one person and looks at it the way a careful reviewer would.
import fs from 'node:fs'
import path from 'node:path'
import { STATE } from '../stack/env.mjs'
import { go } from './ui.mjs'
export const APP = ['', '/cashier', '/members', '/programs', '/campaigns', '/activity', '/gift-cards', '/settings', '/preferences', '/billing', '/staff', '/pager'].map((p) => `/app${p}`)
export const PUBLIC = ['/', '/pricing', '/pricing/loyalty', '/privacy', '/terms', '/support', '/delete-account', '/login', '/register', '/nothing-here']
function inspect() {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' }
  const t = document.body.innerText, english = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) { const x = w.currentNode.textContent.trim(), p = w.currentNode.parentElement; if (/[A-Za-z]{3,}/.test(x) && !/[@/\u0600-\u06FF]/.test(x) && p && !p.closest('svg,script,style,code') && vis(p)) english.add(x.slice(0, 80)) }
  return { chars: t.trim().length, junk: [...new Set(t.match(/\b(undefined|NaN|null|Invalid Date)\b|\[object Object\]|\{[a-z]+\}|\b[a-z]+\.[a-z]+[A-Z][A-Za-z]+\b/g) ?? [])], english: [...english], overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.src && vis(i)).map((i) => i.src), nameless: [...document.querySelectorAll('button,a[href]')].filter((b) => vis(b) && !b.innerText.trim() && !b.getAttribute('aria-label') && !b.title && !b.querySelector('img[alt]:not([alt=""]),[aria-label]')).length,
    unlabeled: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter((i) => vis(i) && !i.labels?.length && !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby') && !i.placeholder && !i.title).length }
}
export async function crawl(page, who, routes) {
  const dir = path.join(STATE, 'shots', who); fs.mkdirSync(dir, { recursive: true }); const rows = []
  for (const r of routes) { page.seen.length = 0; await go(page, r); rows.push({ route: r, at: new URL(page.url()).pathname, ...(await page.evaluate(inspect)), seen: [...page.seen] }); await page.screenshot({ path: path.join(dir, `${r.replace(/\W/g, '_').slice(0, 40)}.png`), fullPage: true }) }
  fs.mkdirSync(path.join(STATE, 'crawl'), { recursive: true }); fs.writeFileSync(path.join(STATE, 'crawl', `${who}.json`), JSON.stringify(rows, null, 1)); page.seen.length = 0; return rows
}
export const broken = (rows) => rows.flatMap((r) => [r.chars < 40 && `${r.route}: empty`, r.overflow > 2 && `${r.route}: ${r.overflow}px wider than the screen`, r.nameless && `${r.route}: ${r.nameless} buttons without a name`, r.unlabeled && `${r.route}: ${r.unlabeled} fields without a label`, ...r.junk.map((j) => `${r.route}: shows ${j}`), ...r.broken.map((b) => `${r.route}: broken image ${b}`), ...r.seen.filter((s) => !(r.route === '/nothing-here' || /auth\/me -> 401/.test(s.text))).map((s) => `${r.route}: ${s.kind} ${s.text}`)].filter(Boolean))
