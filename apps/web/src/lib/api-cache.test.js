import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let cache

beforeEach(async () => {
  vi.resetModules()
  cache = await import('./api-cache.js')
})

afterEach(() => cache.setClock(null))

/** A fetcher whose answers the test releases by hand. */
function deferredFetcher() {
  const calls = []
  const fetcher = vi.fn(
    (path, { signal }) =>
      new Promise((resolve, reject) => {
        calls.push({ path, signal, resolve, reject })
        signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      }),
  )
  return { fetcher, calls }
}

describe('GET cache', () => {
  it('stores an answer and serves it on the next read', async () => {
    const fetcher = vi.fn(async () => ({ items: [1] }))
    expect(cache.readCache('/members')).toBeUndefined()
    await expect(cache.sharedGet('/members', fetcher)).resolves.toEqual({ items: [1] })
    expect(cache.readCache('/members')).toEqual({ items: [1] })
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it('shares one request between concurrent callers (in-flight dedupe)', async () => {
    const { fetcher, calls } = deferredFetcher()
    const a = cache.sharedGet('/programs', fetcher)
    const b = cache.sharedGet('/programs', fetcher)
    expect(fetcher).toHaveBeenCalledOnce()
    calls[0].resolve({ items: ['p'] })
    await expect(Promise.all([a, b])).resolves.toEqual([{ items: ['p'] }, { items: ['p'] }])
  })

  it('keeps a shared request alive until every caller aborts', async () => {
    const { fetcher, calls } = deferredFetcher()
    const one = new AbortController()
    const two = new AbortController()
    const a = cache.sharedGet('/staff', fetcher, { signal: one.signal })
    const b = cache.sharedGet('/staff', fetcher, { signal: two.signal })
    one.abort()
    await expect(a).rejects.toMatchObject({ name: 'AbortError' })
    expect(calls[0].signal.aborted).toBe(false)
    two.abort()
    await expect(b).rejects.toMatchObject({ name: 'AbortError' })
    expect(calls[0].signal.aborted).toBe(true)
    // A later caller starts a new request instead of joining the aborted one.
    cache.sharedGet('/staff', fetcher)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('a forced read (reload) does not join the request in flight', () => {
    const { fetcher } = deferredFetcher()
    cache.sharedGet('/programs', fetcher)
    cache.sharedGet('/programs', fetcher, { force: true })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('expires entries after MAX_AGE_MS', async () => {
    let now = 1_000
    cache.setClock(() => now)
    await cache.sharedGet('/ledger/summary', async () => ({ members: 3 }))
    now += cache.MAX_AGE_MS
    expect(cache.readCache('/ledger/summary')).toEqual({ members: 3 })
    now += 1
    expect(cache.readCache('/ledger/summary')).toBeUndefined()
  })

  it('is bounded and drops the least recently used entry first', async () => {
    for (let i = 0; i < cache.MAX_ENTRIES; i++) await cache.sharedGet(`/members/${i}`, async () => ({ i }))
    expect(cache.readCache('/members/0')).toEqual({ i: 0 }) // touched: now the most recent
    await cache.sharedGet('/members/extra', async () => ({ extra: true }))
    expect(cache.cacheSize()).toBe(cache.MAX_ENTRIES)
    expect(cache.readCache('/members/0')).toEqual({ i: 0 })
    expect(cache.readCache('/members/1')).toBeUndefined()
  })

  it('clearing drops entries and stops an in-flight read from storing a pre-write answer', async () => {
    await cache.sharedGet('/programs', async () => ({ v: 1 }))
    const { fetcher, calls } = deferredFetcher()
    const pending = cache.sharedGet('/members', fetcher)
    cache.clearCache()
    expect(cache.readCache('/programs')).toBeUndefined()
    calls[0].resolve({ stale: true })
    await expect(pending).resolves.toEqual({ stale: true }) // the caller still gets its answer…
    expect(cache.readCache('/members')).toBeUndefined() // …but it is not cached
  })

  it('isolates sessions: another scope never sees the data, and switching clears it', async () => {
    cache.setCacheScope('t1:u1:owner')
    await cache.sharedGet('/members', async () => ({ who: 'u1' }))
    cache.setCacheScope('t2:u2:cashier')
    expect(cache.readCache('/members')).toBeUndefined()
    await cache.sharedGet('/members', async () => ({ who: 'u2' }))
    expect(cache.readCache('/members')).toEqual({ who: 'u2' })
    cache.setCacheScope('t1:u1:owner')
    expect(cache.readCache('/members')).toBeUndefined()
    // Setting the same scope again keeps the cache.
    await cache.sharedGet('/members', async () => ({ who: 'u1' }))
    cache.setCacheScope('t1:u1:owner')
    expect(cache.readCache('/members')).toEqual({ who: 'u1' })
  })

  it('never caches or dedupes auth endpoints', async () => {
    const fetcher = vi.fn(async () => ({ user: {} }))
    await cache.sharedGet('/auth/me', fetcher)
    await Promise.all([cache.sharedGet('/auth/me', fetcher), cache.sharedGet('/auth/me', fetcher)])
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(cache.readCache('/auth/me')).toBeUndefined()
    expect(cache.cacheable('/auth')).toBe(false)
    expect(cache.cacheable('/authors')).toBe(true)
  })

  it('compares answers by value', () => {
    expect(cache.sameData({ a: [1] }, { a: [1] })).toBe(true)
    expect(cache.sameData({ a: [1] }, { a: [2] })).toBe(false)
  })
})
