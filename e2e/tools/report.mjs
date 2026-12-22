// node tools/report.mjs : writes REPORT.md (findings, last journey results, screens looked at per role) from what the last run left behind.
import fs from 'node:fs'
import path from 'node:path'
import { STATE } from '../stack/env.mjs'
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), list = (d, x) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(x)) : [])
const findings = list('findings', '.json').flatMap((f) => read(path.join('findings', f))).sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'major' ? -1 : 1))
const rows = []; const walk = (s, file) => { for (const x of s.specs ?? []) for (const t of x.tests) rows.push({ file, title: x.title, status: t.status, known: t.annotations.filter((a) => a.type === 'finding').map((a) => a.description).join(', ') }); for (const c of s.suites ?? []) walk(c, file) }
if (fs.existsSync(path.join(STATE, 'results.json'))) for (const s of read(path.join(STATE, 'results.json')).suites) walk(s, s.file)
const state = (r) => (r.status === 'skipped' ? 'لم تُشغّل' : r.status !== 'expected' ? 'فشلت' : r.known ? `عيب معروف ${r.known}` : 'نجحت')
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const out = ['# تقرير الاختبار', '', `تاريخ الإصدار: ${new Date().toISOString().slice(0, 10)}`, '', '## العيوب', '', '| الرقم | الأهمية | العيب | ما يحدث | المتوقع | المكان |', '|---|---|---|---|---|---|', ...findings.map((f) => `| ${f.id} | ${f.severity === 'major' ? 'مهم' : 'بسيط'} | ${cell(f.title)} | ${cell(f.seen)} | ${cell(f.expected)} | ${cell(f.where)} |`),
  '', '## الرحلات', '', '| الملف | الرحلة | النتيجة |', '|---|---|---|', ...rows.map((r) => `| ${r.file} | ${cell(r.title)} | ${state(r)} |`), '', '## الصفحات المفتوحة لكل شخص', '', '| الشخص | عدد الصفحات |', '|---|---|', ...list(path.join(STATE, 'crawl'), '.json').map((f) => `| ${f.replace('.json', '')} | ${read(path.join(STATE, 'crawl', f)).length} |`), '']
fs.writeFileSync('REPORT.md', out.join('\n')); console.log(`REPORT.md: ${findings.length} findings, ${rows.length} journeys`)
