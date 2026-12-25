import { computeEarn } from '@mirqam-points/shared'
import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../auth.js'
import { int } from '../db/index.js'
import { HttpError, id, idempotencyKey, pageQuery, parse } from '../http.js'
import { adjust, earn, ensureAccount, mapEntry, redeem, voidEntry } from '../ledger.js'
import { audit } from './util.js'

const ref = z.string().trim().max(120).optional()
const note = z.string().trim().max(500).optional()
const target = { programId: id, memberId: id }
const source = z.enum(['console', 'pos']).default('console')

// purchaseMinor is optional: a stamp card can award a visit without a bill amount.
// visits (stamp cards, no bill) counts several items in one order; the server still prices it (stampsPerVisit × visits).
const earnBody = z
  .object({
    ...target,
    purchaseMinor: z.number().int().min(0).max(100_000_000).optional(),
    visits: z.number().int().min(1).max(20).optional(),
    ref,
    note,
    source,
  })
  .refine((b) => b.visits == null || b.purchaseMinor == null, { message: 'send purchaseMinor or visits' })
// Either a raw number of points, or a catalogue reward the server prices (cost × quantity).
const redeemBody = z
  .object({
    ...target,
    points: z.number().int().min(1).max(10_000_000).optional(),
    rewardId: id.optional(),
    quantity: z.number().int().min(1).max(50).optional(),
    ref,
    note,
    source,
  })
  .refine((b) => (b.points == null) !== (b.rewardId == null), { message: 'send points or rewardId' })
  .refine((b) => b.rewardId != null || b.quantity == null, { message: 'quantity needs rewardId' })
const adjustBody = z.object({
  ...target,
  points: z
    .number()
    .int()
    .min(-10_000_000)
    .max(10_000_000)
    .refine((v) => v !== 0),
  note: z.string().trim().min(3).max(500),
})
const voidBody = z.object({ entryId: id, note })
// Both inputs are inclusive Riyadh calendar dates. Keep the predicates on raw
// timestamps so the tenant/created_at indexes also work for narrow windows.
const day = z.iso
  .date()
  .refine((v) => !v.startsWith('0000'))
  .optional()
const periodQuery = z.object({ from: day, to: day }).refine(({ from, to }) => (!from && !to) || (from && to && from <= to))
function periodParams(req) {
  const { from, to } = parse(periodQuery, req.query)
  return [req.auth.tenantId, from ?? '-infinity', to ?? 'infinity']
}
const start = "($2::date::timestamp AT TIME ZONE 'Asia/Riyadh')"
const end = "(($3::date + 1)::timestamp AT TIME ZONE 'Asia/Riyadh')"

const listQuery = pageQuery.extend({
  memberId: id.optional(),
  programId: id.optional(),
  kind: z.enum(['earn', 'redeem', 'adjust', 'void', 'expire']).optional(),
})

async function loadTarget(db, tenantId, { programId, memberId }) {
  const {
    rows: [program],
  } = await db.query('SELECT * FROM programs WHERE id = $1 AND tenant_id = $2', [programId, tenantId])
  if (!program) throw new HttpError(404, 'program_not_found')
  const {
    rows: [member],
  } = await db.query('SELECT id FROM members WHERE id = $1 AND tenant_id = $2 AND erased_at IS NULL', [memberId, tenantId])
  if (!member) throw new HttpError(404, 'member_not_found')
  return program
}

const actor = (req, extra) => ({ tenantId: req.auth.tenantId, actorUserId: req.auth.userId, idempotencyKey: idempotencyKey(req), ...extra })

export default function ledgerRoutes({ db, wallet }) {
  const r = Router()
  r.use(requireAuth)

  // Points are computed server-side from the purchase so a cashier cannot type arbitrary points.
  r.post('/earn', requireRole('manager', 'cashier'), async (req, res) => {
    const body = parse(earnBody, req.body)
    const program = await loadTarget(db, req.auth.tenantId, body)
    if (program.status !== 'active') throw new HttpError(422, 'program_not_active')
    // Without an amount only a stamp card with no minimum purchase can earn (a flat stamp per visit).
    if (body.purchaseMinor == null && (program.type !== 'stamps' || program.config.minPurchaseMinor > 0)) throw new HttpError(422, 'purchase_required')
    const points = computeEarn(program.type, program.config, body.purchaseMinor ?? 0) * (body.visits ?? 1)
    if (points <= 0) throw new HttpError(422, 'nothing_to_earn')
    const account = await ensureAccount(db, { tenantId: req.auth.tenantId, ...body })
    const result = await earn(
      db,
      actor(req, { accountId: account.id, points, purchaseMinor: body.purchaseMinor, ref: body.ref, note: body.note, source: body.source }),
    )
    // Wallet passes refresh in the background; the transaction never waits on Apple/Google.
    if (!result.replayed) wallet.notifyAccount(result.entry.accountId)
    res.status(result.replayed ? 200 : 201).json(result)
  })

  r.post('/redeem', requireRole('manager', 'cashier'), async (req, res) => {
    const body = parse(redeemBody, req.body)
    const program = await loadTarget(db, req.auth.tenantId, body)
    if (program.status !== 'active') throw new HttpError(422, 'program_not_active')
    const {
      rows: [account],
    } = await db.query('SELECT id FROM accounts WHERE program_id = $1 AND member_id = $2 AND tenant_id = $3', [
      body.programId,
      body.memberId,
      req.auth.tenantId,
    ])
    if (!account) throw new HttpError(422, 'insufficient_balance')
    let points = body.points
    let reward = null
    if (body.rewardId) {
      const {
        rows: [row],
      } = await db.query("SELECT id, name, cost FROM rewards WHERE id = $1 AND program_id = $2 AND tenant_id = $3 AND status = 'active'", [
        body.rewardId,
        body.programId,
        req.auth.tenantId,
      ])
      if (!row) throw new HttpError(404, 'reward_not_found')
      reward = { id: row.id, name: row.name, quantity: body.quantity ?? 1 }
      points = int(row.cost) * reward.quantity
    }
    const result = await redeem(
      db,
      actor(req, {
        accountId: account.id,
        points,
        ref: body.ref,
        note: body.note,
        source: body.source,
        rewardId: reward?.id,
        rewardQty: reward?.quantity,
      }),
    )
    // Wallet passes refresh in the background; the transaction never waits on Apple/Google.
    if (!result.replayed) wallet.notifyAccount(result.entry.accountId)
    res.status(result.replayed ? 200 : 201).json(reward ? { ...result, reward } : result)
  })

  r.post('/adjust', requireRole('manager'), async (req, res) => {
    const body = parse(adjustBody, req.body)
    await loadTarget(db, req.auth.tenantId, body)
    const account = await ensureAccount(db, { tenantId: req.auth.tenantId, ...body })
    const result = await adjust(db, actor(req, { accountId: account.id, points: body.points, note: body.note }))
    if (!result.replayed) await audit(db, req, 'ledger.adjusted', result.entry.id, { points: body.points, note: body.note })
    // Wallet passes refresh in the background; the transaction never waits on Apple/Google.
    if (!result.replayed) wallet.notifyAccount(result.entry.accountId)
    res.status(result.replayed ? 200 : 201).json(result)
  })

  r.post('/void', requireRole('manager'), async (req, res) => {
    const body = parse(voidBody, req.body)
    // An erased member's history is closed: nothing may put points back on their account.
    const {
      rows: [owner],
    } = await db.query(
      'SELECT m.erased_at FROM ledger_entries e JOIN accounts a ON a.id = e.account_id JOIN members m ON m.id = a.member_id WHERE e.id = $1 AND e.tenant_id = $2',
      [body.entryId, req.auth.tenantId],
    )
    if (owner?.erased_at) throw new HttpError(404, 'member_not_found')
    const result = await voidEntry(db, actor(req, { entryId: body.entryId, note: body.note }))
    if (!result.replayed) await audit(db, req, 'ledger.voided', body.entryId, { note: body.note })
    // Wallet passes refresh in the background; the transaction never waits on Apple/Google.
    if (!result.replayed) wallet.notifyAccount(result.entry.accountId)
    res.status(result.replayed ? 200 : 201).json(result)
  })

  r.get('/entries', async (req, res) => {
    const q = parse(listQuery, req.query)
    const where = ['e.tenant_id = $1', `e.created_at >= ${start}`, `e.created_at < ${end}`]
    const params = periodParams(req)
    for (const [col, value] of [
      ['a.member_id', q.memberId],
      ['a.program_id', q.programId],
      ['e.kind', q.kind],
    ]) {
      if (value) {
        params.push(value)
        where.push(`${col} = $${params.length}`)
      }
    }
    const filter = where.join(' AND ')
    const from = 'FROM ledger_entries e JOIN accounts a ON a.id = e.account_id'
    const [
      { rows },
      {
        rows: [count],
      },
    ] = await Promise.all([
      db.query(
        `SELECT e.*, a.member_id, a.program_id, m.phone, m.name AS member_name, p.name AS program_name, p.type AS program_type,
                CASE WHEN u.deleted_at IS NULL THEN u.name END AS actor_name, rw.name AS reward_name,
                (SELECT 1 FROM ledger_entries v WHERE v.reverses_entry_id = e.id) IS NOT NULL AS voided
           ${from}
           JOIN members m ON m.id = a.member_id
           JOIN programs p ON p.id = a.program_id
           LEFT JOIN users u ON u.id = e.actor_user_id
           LEFT JOIN rewards rw ON rw.id = e.reward_id
          WHERE ${filter} ORDER BY e.created_at DESC LIMIT ${q.limit} OFFSET ${q.offset}`,
        params,
      ),
      db.query(`SELECT count(*)::int AS total ${from} WHERE ${filter}`, params),
    ])
    res.json({
      items: rows.map((e) => ({
        ...mapEntry(e),
        voided: e.voided,
        member: { id: e.member_id, phone: e.phone, name: e.member_name },
        program: { id: e.program_id, name: e.program_name, type: e.program_type },
        actorName: e.actor_name,
        rewardName: e.reward_name ?? null,
      })),
      total: count.total,
      limit: q.limit,
      offset: q.offset,
    })
  })

  /* Totals are split by program type: points and stamps are different units
     and summing them would produce a meaningless number. */
  r.get('/summary', async (req, res) => {
    const params = periodParams(req)
    // Flows belong to the selected window. The closing balance also includes
    // all earlier entries, adjustments, expirations and reversals.
    const [
      { rows: flows },
      {
        rows: [counts],
      },
    ] = await Promise.all([
      db.query(
        `SELECT p.type,
                SUM(e.amount) AS outstanding,
                COALESCE(SUM(e.amount) FILTER (WHERE e.kind = 'earn' AND e.created_at >= ${start}), 0) AS earned,
                COALESCE(-SUM(e.amount) FILTER (WHERE e.kind = 'redeem' AND e.created_at >= ${start}), 0) AS redeemed,
                COUNT(*) FILTER (WHERE e.created_at >= ${start}) AS entries
           FROM ledger_entries e JOIN accounts a ON a.id = e.account_id JOIN programs p ON p.id = a.program_id
          WHERE e.tenant_id = $1 AND e.created_at < ${end} GROUP BY p.type`,
        params,
      ),
      db.query(
        `SELECT COUNT(*) FILTER (WHERE created_at < ${end}) AS members,
                COUNT(*) FILTER (WHERE created_at >= ${start} AND created_at < ${end}) AS joined,
                COUNT(*) FILTER (WHERE created_at > now() - interval '30 days') AS members_30d,
                COUNT(*) > 0 AS has_members,
                EXISTS (SELECT 1 FROM ledger_entries WHERE tenant_id = $1 AND kind = 'earn') AS has_earned,
                (SELECT count(*) FROM programs WHERE tenant_id = $1 AND status = 'active') AS active_programs,
                (SELECT count(*) FROM ledger_entries WHERE tenant_id = $1 AND created_at > now() - interval '30 days') AS entries_30d
           FROM members WHERE tenant_id = $1 AND erased_at IS NULL`,
        params,
      ),
    ])
    const byType = (type) => {
      const flow = flows.find((r) => r.type === type)
      return { earned: int(flow?.earned ?? 0), redeemed: int(flow?.redeemed ?? 0), outstanding: int(flow?.outstanding ?? 0) }
    }
    res.json({
      hasMembers: counts.has_members,
      hasEarned: counts.has_earned,
      joined: int(counts.joined),
      entries: flows.reduce((n, row) => n + int(row.entries), 0),
      members: int(counts.members),
      members30d: int(counts.members_30d),
      activePrograms: int(counts.active_programs),
      entries30d: int(counts.entries_30d),
      points: byType('points'),
      stamps: byType('stamps'),
    })
  })

  return r
}
