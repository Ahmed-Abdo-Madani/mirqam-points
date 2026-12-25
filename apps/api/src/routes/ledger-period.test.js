import { once } from 'node:events'
import express from 'express'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { errorHandler } from '../http.js'
import { earn, ensureAccount, redeem } from '../ledger.js'
import { freshDb, seedTenant } from '../testing.js'
import ledgerRoutes from './ledger.js'

let db
let server
let base
let tenant

beforeAll(async () => {
  db = await freshDb()
  await db.exec("ALTER TABLE members ALTER COLUMN created_at SET DEFAULT '2024-02-28 21:00Z'")
  tenant = await seedTenant(db)
  const other = await seedTenant(db)
  const account = await ensureAccount(db, tenant)
  const args = { tenantId: tenant.tenantId, accountId: account.id }

  // Shift the clock only in this disposable schema. Exercise real posting logic.
  await db.exec("ALTER TABLE ledger_entries ALTER COLUMN created_at SET DEFAULT '2024-02-28 20:59:59.999Z'")
  await earn(db, { ...args, points: 25, idempotencyKey: 'opening-earn' })
  await db.exec("ALTER TABLE ledger_entries ALTER COLUMN created_at SET DEFAULT '2024-02-28 21:00Z'")
  await earn(db, { ...args, points: 10, idempotencyKey: 'first-earn' })
  await earn(db, { tenantId: other.tenantId, accountId: (await ensureAccount(db, other)).id, points: 999, idempotencyKey: 'other-earn' })
  await db.exec("ALTER TABLE ledger_entries ALTER COLUMN created_at SET DEFAULT '2024-02-29 20:59:59.999999Z'")
  await redeem(db, { ...args, points: 5, idempotencyKey: 'last-redeem' })
  await db.exec("ALTER TABLE ledger_entries ALTER COLUMN created_at SET DEFAULT '2024-02-29 21:00Z'")
  await earn(db, { ...args, points: 1, idempotencyKey: 'tomorrow-earn' })

  const app = express()
  app.use((req, _res, next) => {
    req.auth = { tenantId: tenant.tenantId }
    next()
  })
  app.use(ledgerRoutes({ db }))
  app.use(errorHandler)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}`
})
afterAll(async () => {
  server?.close()
  await db?.close()
})

const day = 'from=2024-02-29&to=2024-02-29'
const get = async (path) => (await fetch(base + path)).json()

it('counts inclusive Riyadh days, carries the opening balance and excludes other tenants', async () => {
  expect(await get(`/summary?${day}`)).toMatchObject({ members: 1, joined: 1, entries: 2, points: { earned: 10, redeemed: 5, outstanding: 30 } })
  expect(await get('/summary')).toMatchObject({ members: 1, joined: 1, entries: 4, points: { earned: 36, redeemed: 5, outstanding: 31 } })
  expect(await get('/summary?from=2024-02-01&to=2024-02-28')).toMatchObject({ members: 0, joined: 0, entries: 1, hasEarned: true, hasMembers: true })
})

it('filters before paging, including when combined with member, program and kind', async () => {
  expect(await get(`/entries?${day}&limit=1`)).toMatchObject({ total: 2, items: [{ amount: -5 }] })
  expect(await get(`/entries?${day}&memberId=${tenant.memberId}&programId=${tenant.programId}&kind=earn`)).toMatchObject({ total: 1, items: [{ amount: 10 }] })
})

it('rejects partial, malformed and reversed periods on both routes', async () => {
  for (const route of ['entries', 'summary']) {
    for (const query of ['from=2024-02-01', 'to=2024-02-01', 'from=2024-02-30&to=2024-03-01', 'from=2024-03-01&to=2024-02-29']) {
      expect((await fetch(`${base}/${route}?${query}`)).status).toBe(400)
    }
  }
})
