// Starts Mirqam Loyalty the way Render does (the server applies its migrations, and serves the built console) on a real PostgreSQL. Ctrl+C stops it.
//   --reset            start from an empty database
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'
import EmbeddedPostgres from 'embedded-postgres'
import pgLib from 'pg'
import { DB, PORT, ROOT, STATE, URL_APP, appEnv } from './env.mjs'

const data = path.join(STATE, 'pgdata')
// Another program on one of our ports would be tested in place of ours, so refuse to start.
const portFree = (port) => new Promise((ok) => { const s = net.connect(port, 'localhost'); s.once('connect', () => { s.destroy(); ok(false) }); s.once('error', () => ok(true)) })
for (const [k, port] of Object.entries(PORT)) if (!(await portFree(port))) { console.error(`port ${port} (${k}) is in use by another program; stop it or change PORT in stack/env.mjs`); process.exit(1) }
if (process.argv.includes('--reset')) for (const f of ['pgdata', 'people.json', 'emails.jsonl', 'blocked.jsonl']) fs.rmSync(path.join(STATE, f), { recursive: true, force: true })
let app, stopping = false
const note = (m) => fs.appendFileSync(path.join(STATE, 'logs', 'postgres.log'), `${m}\n`)
const pg = new EmbeddedPostgres({ databaseDir: data, user: 'postgres', password: 'postgres', port: PORT.pg, persistent: true, authMethod: 'trust', initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: note, onError: note })
async function stop(code = 0) {
  if (stopping) return; stopping = true
  if (app?.exitCode === null) process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(app.pid), '/T', '/F'], { stdio: 'ignore' }) : app.kill('SIGTERM')
  await pg.stop().catch(() => {}); fs.rmSync(path.join(STATE, 'up.json'), { force: true }); process.exit(code)
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => stop())
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => { console.error('Error:', e ?? 'the database did not start; see .state/logs/postgres.log'); void stop(1) })
const query = async (url, sql, args) => { const c = new pgLib.Client({ connectionString: url }); await c.connect(); try { return await c.query(sql, args) } finally { await c.end() } }

if (!fs.existsSync(path.join(data, 'PG_VERSION'))) await pg.initialise()
await pg.start()
const admin = DB.replace(/\/[^/]+$/, '/postgres'), name = DB.split('/').pop()
if (!(await query(admin, 'SELECT 1 FROM pg_database WHERE datname=$1', [name])).rowCount) await query(admin, `CREATE DATABASE ${name} ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`)
// Optional and kept outside this repository: connects the server to a billing test service.
const link = path.join(STATE, '..', 'stack', 'billing-link.mjs')
const more = process.env.E2E_BILLING_DIR && fs.existsSync(link) ? await (await import(pathToFileURL(link).href)).connect(query) : {}
const env = await appEnv(more), log = fs.openSync(path.join(STATE, 'logs', 'app.log'), 'a')
app = spawn(process.execPath, ['apps/api/src/server.js'], { cwd: ROOT, env, stdio: ['ignore', log, log] })
app.on('exit', (c) => { if (!stopping) { console.error(`the server stopped (code ${c}); see .state/logs/app.log`); void stop(1) } })
for (let i = 0; ; i++) { try { if ((await fetch(`http://localhost:${PORT.app}/api/health`)).ok) break } catch {} if (i > 120) { console.error('the server did not answer'); await stop(1) } await new Promise((r) => setTimeout(r, 500)) }
fs.writeFileSync(path.join(STATE, 'up.json'), JSON.stringify({ pid: process.pid, url: URL_APP, billing: Boolean(more.BILLING_URL) }))
console.log(`\nENVIRONMENT READY\n  مرقام ولاء   ${URL_APP}\n`)
setInterval(() => {}, 1 << 30)
