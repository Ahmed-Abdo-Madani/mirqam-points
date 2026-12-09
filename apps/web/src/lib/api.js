/* Thin fetch wrapper for the API.
   - Web: same-origin requests with the HttpOnly session cookie.
   - Native app (Capacitor build, VITE_NATIVE=1): the API lives at VITE_API_BASE
     and the session is a bearer token kept in the app's storage.
   Every write sends JSON (the server's CSRF guard requires it). Ledger writes
   pass `idempotencyKey` — reuse the same key when retrying the same action.
   `useApi` reads through a stale-while-revalidate cache (./api-cache.js); any
   write made here clears it. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { clearCache, readCache, sameData, sharedGet } from './api-cache.js'

export class ApiError extends Error {
  constructor(status, code, body) {
    super(code)
    this.status = status
    this.code = code
    this.body = body
  }
}

export const UNAUTHENTICATED_EVENT = 'mp:unauthenticated'

export const NATIVE = import.meta.env.VITE_NATIVE === '1'
const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '')
const TOKEN_KEY = 'mp-token'

/** Public origin for links customers open (pass pages, gift cards, join posters). */
export const publicOrigin = () => API_BASE || window.location.origin
/** Server-relative asset paths (merchant logos) resolved against the API origin, which differs in the native app. */
export const assetUrl = (path) => (path?.startsWith('/') ? `${API_BASE}${path}` : path || null)

export const sessionToken = {
  get: () => (NATIVE ? localStorage.getItem(TOKEN_KEY) : null),
  set: (token) => NATIVE && token && localStorage.setItem(TOKEN_KEY, token),
  clear: () => NATIVE && localStorage.removeItem(TOKEN_KEY),
}

export async function api(path, { method = 'GET', body, idempotencyKey, signal } = {}) {
  // Billing is website-only. Block native requests before tokens or fetch are touched.
  if (NATIVE && /^\/billing(?:\/|[?#]|$)/i.test(path) && !(method.toUpperCase() === 'GET' && path === '/billing/state')) {
    throw new ApiError(403, 'forbidden')
  }
  const headers = { accept: 'application/json' }
  const write = method !== 'GET'
  if (write) headers['content-type'] = 'application/json'
  if (idempotencyKey) headers['idempotency-key'] = idempotencyKey
  if (NATIVE) {
    headers['x-mp-client'] = 'mobile'
    const token = sessionToken.get()
    if (token) headers.authorization = `Bearer ${token}`
  }
  let res
  let data
  try {
    try {
      res = await fetch(`${API_BASE}/api${path}`, {
        method,
        headers,
        body: write ? JSON.stringify(body ?? {}) : undefined,
        credentials: NATIVE ? 'omit' : 'same-origin',
        signal,
      })
    } catch (err) {
      if (err.name === 'AbortError') throw err
      throw new ApiError(0, 'network_error')
    }
    data = res.status === 204 ? null : await res.json().catch(() => null)
  } finally {
    // A write (even a failed or interrupted one) may have changed what any cached GET would answer.
    if (write) clearCache()
  }
  if (!res.ok) {
    if (res.status === 401 && path !== '/auth/me' && path !== '/auth/login') window.dispatchEvent(new Event(UNAUTHENTICATED_EVENT))
    throw new ApiError(res.status, data?.error || 'http_error', data)
  }
  return data
}

export const newKey = () => crypto.randomUUID()

/* One idempotency key per distinct request. Retrying the same request reuses
   the key (the server replays instead of double-posting); changing anything in
   the request — the fingerprint — yields a fresh key during that same render,
   so a fast submit can never pair an old key with a new payload. */
export function useIdempotencyKey(fingerprint) {
  const ref = useRef(null)
  if (!ref.current || ref.current.fingerprint !== fingerprint) ref.current = { fingerprint, key: newKey() }
  return {
    key: ref.current.key,
    /** Call after success so an identical follow-up request is a new transaction. */
    rotate: () => {
      ref.current = { fingerprint, key: newKey() }
    },
  }
}

/** GET with loading/error state; `reload()` refetches. Pass null to skip.
    Stale-while-revalidate: a page seen in the last few minutes renders its
    cached data at once (`loading` false, `refreshing` true) and swaps in the
    fresh answer only if it differs. `loading` is true only when there is
    nothing for this path to show yet, or after `reload()`.
    `{ fresh: true }` never shows cached data (e.g. a balance a cashier acts on). */
export function useApi(path, { fresh = false } = {}) {
  const [state, setState] = useState(() => {
    const cached = path && !fresh ? readCache(path) : undefined
    return { data: cached ?? null, error: null, loading: Boolean(path) && cached === undefined, refreshing: false }
  })
  const [tick, setTick] = useState(0)
  const forced = useRef(false)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `tick` is the reload trigger.
  useEffect(() => {
    if (!path) return undefined
    const force = forced.current || fresh
    forced.current = false
    const ctrl = new AbortController()
    const cached = force ? undefined : readCache(path)
    if (cached !== undefined) {
      setState((s) => ({ data: sameData(s.data, cached) ? s.data : cached, error: null, loading: false, refreshing: true }))
    } else {
      setState((s) => ({ ...s, loading: true, refreshing: false, error: null }))
    }
    sharedGet(path, api, { signal: ctrl.signal, force })
      .then((data) => setState((s) => ({ data: sameData(s.data, data) ? s.data : data, error: null, loading: false, refreshing: false })))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((s) => ({ ...s, error, loading: false, refreshing: false }))
      })
    return () => ctrl.abort()
  }, [path, tick, fresh])
  const reload = useCallback(() => {
    forced.current = true
    setTick((n) => n + 1)
  }, [])
  return { ...state, reload }
}
