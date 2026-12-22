/* Stale-while-revalidate cache for dashboard GETs.
   The API is ~0.5 s away from most merchants, so a page that refetches on
   every visit shows a skeleton every time. `useApi` reads this cache first,
   shows what it has at once and refreshes in the background.

   Rules:
   - Entries are keyed by session scope + path, live MAX_AGE_MS, and the map
     keeps at most MAX_ENTRIES (least recently used dropped first).
   - Concurrent GETs of the same path share one request (in-flight dedupe);
     the shared request is aborted only when every caller has aborted.
   - Any write (non-GET) and any change of session clears everything. A GET
     that was already in flight when the cache was cleared does not store its
     (possibly pre-write) answer.
   - Auth endpoints are never cached. */

export const MAX_AGE_MS = 5 * 60_000
export const MAX_ENTRIES = 60

const entries = new Map() // key -> { data, at }
const inflight = new Map() // key -> { promise, ctrl, users }
let scope = ''
let generation = 0
let clock = () => Date.now()

/** Tests only: replace the clock. */
export const setClock = (fn) => {
  clock = fn || (() => Date.now())
}

export const cacheable = (path) => typeof path === 'string' && !/^\/auth(?:\/|[?#]|$)/i.test(path)

const keyOf = (path) => `${scope}\u0000${path}`

/** Drops every entry and detaches in-flight requests so they cannot store stale answers. */
export function clearCache() {
  entries.clear()
  inflight.clear()
  generation++
}

/** Who the cached data belongs to (workspace + user + role). A different scope clears the cache. */
export function setCacheScope(next) {
  const value = next ?? ''
  if (value === scope) return
  scope = value
  clearCache()
}

/** The cached answer for `path` if it is younger than MAX_AGE_MS, else undefined. */
export function readCache(path) {
  if (!cacheable(path)) return undefined
  const key = keyOf(path)
  const hit = entries.get(key)
  if (!hit) return undefined
  if (clock() - hit.at > MAX_AGE_MS) {
    entries.delete(key)
    return undefined
  }
  // Re-insert so the Map's order stays least-recently-used first.
  entries.delete(key)
  entries.set(key, hit)
  return hit.data
}

function store(key, data) {
  entries.delete(key)
  entries.set(key, { data, at: clock() })
  while (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value)
}

export const cacheSize = () => entries.size

const abortError = () => new DOMException('The operation was aborted.', 'AbortError')

/** GET `path` through `fetcher(path, { signal })`, sharing one request between concurrent callers
    and storing the answer. `force` skips joining a request already in flight (a reload). */
export function sharedGet(path, fetcher, { signal, force = false } = {}) {
  if (!cacheable(path)) return fetcher(path, { signal })
  if (signal?.aborted) return Promise.reject(abortError())
  const key = keyOf(path)
  let flight = force ? undefined : inflight.get(key)
  if (!flight) {
    const ctrl = new AbortController()
    const gen = generation
    const created = { ctrl, users: 0 }
    created.promise = fetcher(path, { signal: ctrl.signal }).then((data) => {
      if (gen === generation) store(key, data)
      return data
    })
    created.promise
      .finally(() => {
        if (inflight.get(key) === created) inflight.delete(key)
      })
      .catch(() => {})
    inflight.set(key, created)
    flight = created
  }
  const joined = flight
  joined.users++
  return new Promise((resolve, reject) => {
    let settled = false
    const onAbort = () => {
      if (settled) return
      settled = true
      joined.users--
      if (joined.users === 0) {
        joined.ctrl.abort()
        if (inflight.get(key) === joined) inflight.delete(key)
      }
      reject(abortError())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    joined.promise.then(
      (data) => {
        if (settled) return
        settled = true
        signal?.removeEventListener('abort', onAbort)
        resolve(data)
      },
      (err) => {
        if (settled) return
        settled = true
        signal?.removeEventListener('abort', onAbort)
        reject(err)
      },
    )
  })
}

/** True when two JSON answers carry the same data (so the page keeps the object it has). */
export function sameData(a, b) {
  if (a === b) return true
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return false
  }
}
