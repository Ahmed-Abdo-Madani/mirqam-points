// Settings of the local production-like environment. Nothing here is used by a live service.
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const ROOT = path.resolve(E2E, '..')
export const STATE = path.join(E2E, '.state')
export const PORT = { app: 4760, pg: 5546 }
export const URL_APP = `http://loyalty.localhost:${PORT.app}`
export const DB = `postgresql://postgres:postgres@127.0.0.1:${PORT.pg}/points_test`
fs.mkdirSync(path.join(STATE, 'logs'), { recursive: true })

/** Random secrets, made once per environment and kept in .state (git-ignored). */
export function secrets() {
  const f = path.join(STATE, 'secrets.json')
  if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify({ billingKey: randomBytes(32).toString('hex'), webhook: `whsec_${randomBytes(24).toString('hex')}` }))
  return JSON.parse(fs.readFileSync(f, 'utf8'))
}
export const sha256 = (s) => createHash('sha256').update(s).digest('hex')

// An allowlist, never the whole shell environment: a real key or a live DATABASE_URL on this machine cannot reach the server.
const SYSTEM = ['PATH', 'Path', 'PATHEXT', 'SystemRoot', 'SYSTEMROOT', 'windir', 'ComSpec', 'TEMP', 'TMP', 'HOME', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA', 'NUMBER_OF_PROCESSORS', 'LANG']
export function cleanEnv(extra) {
  const env = {}
  for (const k of SYSTEM) if (process.env[k] !== undefined) env[k] = process.env[k]
  return { ...env, TZ: 'UTC', E2E_STATE: STATE, NODE_OPTIONS: `--require "${path.join(E2E, 'stack', 'guard.cjs').replace(/\\/g, '/')}"`, ...extra }
}
const b64 = (s) => Buffer.from(s).toString('base64')
export const appEnv = async (more = {}) => {
  // Throwaway certificates of the repository's own tests: Apple passes are signed for real, only not by Apple's chain.
  const c = (await import('../../apps/api/src/wallet/test-certs.js')).testAppleCredentials()
  return cleanEnv({
    // Not "production": that insists on https and Secure cookies. The paywall is on, as it is for customers.
    NODE_ENV: 'test', PORT: String(PORT.app), PUBLIC_URL: URL_APP, DATABASE_URL: DB, SECRET_KEY: secrets().billingKey, AUTH_RATE_LIMIT: '1000', BILLING_ENFORCE: '1', MIRQAM_POS_API_URL: 'http://127.0.0.1:9',
    APPLE_PASS_TYPE_ID: c.passTypeId, APPLE_TEAM_ID: c.teamId, APPLE_PASS_CERT_PEM: b64(c.certPem), APPLE_PASS_KEY_PEM: b64(c.keyPem), APPLE_WWDR_PEM: b64(c.wwdrPem), APPLE_APNS_HOST: c.apnsHost, ...more,
  })
}
