// Stops the environment started by up.mjs (only the process it wrote down, and its children).
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { STATE } from './env.mjs'
const f = path.join(STATE, 'up.json')
if (!fs.existsSync(f)) { console.log('not running'); process.exit(0) }
const { pid } = JSON.parse(fs.readFileSync(f, 'utf8'))
const pgPid = (() => { try { return fs.readFileSync(path.join(STATE, 'pgdata/postmaster.pid'), 'utf8').split('\n')[0].trim() } catch { return '' } })()
const kill = (p) => process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(p), '/T', '/F'], { stdio: 'ignore' }) : process.kill(Number(p), 'SIGTERM')
kill(pid)
if (pgPid && process.platform === 'win32') kill(pgPid)
fs.rmSync(f, { force: true })
console.log('stopped')
