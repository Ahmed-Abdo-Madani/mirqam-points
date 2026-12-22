/* useApi's stale-while-revalidate behaviour, driven through a minimal hook
   runtime (useState/useRef/useCallback/useEffect) standing in for React. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sameDeps = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))

function createHooks() {
  let current = null
  const slot = () => current.slots[current.index++]
  const put = (value) => {
    current.slots[current.index - 1] = value
    return value
  }
  const runtime = {
    useState(init) {
      const owner = current
      const i = owner.index
      const s = slot()
      if (s) return s
      const box = []
      box[0] = typeof init === 'function' ? init() : init
      box[1] = (next) => {
        const value = typeof next === 'function' ? next(box[0]) : next
        if (Object.is(value, box[0])) return
        box[0] = value
        owner.slots[i] = [value, box[1]]
        owner.dirty = true
      }
      return put([box[0], box[1]])
    },
    useRef(init) {
      return slot() ?? put({ current: init })
    },
    useCallback(fn, deps) {
      const s = slot()
      if (s && sameDeps(s.deps, deps)) return s.fn
      return put({ fn, deps }).fn
    },
    useEffect(fn, deps) {
      const s = slot()
      if (s && sameDeps(s.deps, deps)) return
      const i = current.index - 1
      const owner = current
      put({ deps, cleanup: s?.cleanup })
      owner.effects.push(() => {
        s?.cleanup?.()
        owner.slots[i] = { deps, cleanup: fn() }
      })
    },
  }

  /** Mounts `hook(props)`; `result()` is the latest return value. */
  function renderHook(hook, props) {
    const inst = { slots: [], index: 0, effects: [], dirty: false, props, value: undefined }
    const render = () => {
      for (let n = 0; n < 20; n++) {
        current = inst
        inst.index = 0
        inst.dirty = false
        inst.effects = []
        inst.value = hook(inst.props)
        current = null
        for (const run of inst.effects) run()
        if (!inst.dirty) return
      }
      throw new Error('render loop')
    }
    render()
    return {
      result: () => inst.value,
      rerender: (next) => {
        if (next !== undefined) inst.props = next
        render()
      },
      /** Lets pending fetches settle, then re-renders with any state they set. */
      settle: async () => {
        for (let n = 0; n < 5; n++) await new Promise((r) => setTimeout(r, 0))
        if (inst.dirty) render()
      },
      unmount: () => {
        for (const s of inst.slots) s?.cleanup?.()
      },
    }
  }
  return { runtime, renderHook }
}

let hooks
let server
let mod

/** fetch stub: answers come from `server.answers[path]`; `server.hold` keeps requests pending. */
function stubFetch() {
  const s = { answers: {}, calls: [], hold: false, pending: [] }
  const fetch = vi.fn((url, init = {}) => {
    const path = url.replace(/^\/api/, '')
    s.calls.push({ path, method: init.method, signal: init.signal })
    return new Promise((resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
      const answer = () => {
        const a = s.answers[path] ?? { status: 200, body: {} }
        resolve({ ok: a.status < 400, status: a.status, json: async () => a.body })
      }
      if (s.hold) s.pending.push(answer)
      else answer()
    })
  })
  vi.stubGlobal('fetch', fetch)
  return s
}

const ok = (body) => ({ status: 200, body })

beforeEach(async () => {
  vi.resetModules()
  hooks = createHooks()
  vi.doMock('react', () => hooks.runtime)
  server = stubFetch()
  mod = await import('./api.js')
})

afterEach(() => {
  vi.doUnmock('react')
  vi.unstubAllGlobals()
})

const gets = (path) => server.calls.filter((c) => c.path === path && !c.method?.match(/POST|PUT|PATCH|DELETE/)).length

describe('useApi (stale-while-revalidate)', () => {
  it('first visit: skeleton state, then data', async () => {
    server.answers['/members'] = ok({ items: [{ id: 1 }] })
    const h = hooks.renderHook((p) => mod.useApi(p), '/members')
    expect(h.result()).toMatchObject({ data: null, loading: true, error: null })
    await h.settle()
    expect(h.result()).toMatchObject({ data: { items: [{ id: 1 }] }, loading: false, error: null })
  })

  it('second visit: cached data at once (no loading), refreshed in the background', async () => {
    server.answers['/members'] = ok({ items: [{ id: 1 }] })
    const first = hooks.renderHook((p) => mod.useApi(p), '/members')
    await first.settle()
    first.unmount()

    const again = hooks.renderHook((p) => mod.useApi(p), '/members')
    expect(again.result()).toMatchObject({ data: { items: [{ id: 1 }] }, loading: false, refreshing: true })
    const shown = again.result().data
    await again.settle()
    expect(gets('/members')).toBe(2)
    // Same answer: the page keeps the very same object (no needless re-render of rows).
    expect(again.result().data).toBe(shown)
    expect(again.result().refreshing).toBe(false)
  })

  it('swaps in fresh data when the background answer differs', async () => {
    server.answers['/programs'] = ok({ items: ['old'] })
    const first = hooks.renderHook((p) => mod.useApi(p), '/programs')
    await first.settle()
    first.unmount()
    server.answers['/programs'] = ok({ items: ['new'] })
    const again = hooks.renderHook((p) => mod.useApi(p), '/programs')
    expect(again.result().data).toEqual({ items: ['old'] })
    await again.settle()
    expect(again.result().data).toEqual({ items: ['new'] })
  })

  it('any write clears the cache, so the next visit waits for fresh data', async () => {
    server.answers['/members'] = ok({ items: [] })
    const first = hooks.renderHook((p) => mod.useApi(p), '/members')
    await first.settle()
    first.unmount()
    server.answers['/members/x'] = { status: 201, body: { id: 'x' } }
    await mod.api('/members/x', { method: 'POST', body: {} })
    const again = hooks.renderHook((p) => mod.useApi(p), '/members')
    expect(again.result()).toMatchObject({ data: null, loading: true })
  })

  it('a failed write clears the cache too', async () => {
    server.answers['/staff'] = ok({ items: [] })
    const first = hooks.renderHook((p) => mod.useApi(p), '/staff')
    await first.settle()
    first.unmount()
    server.answers['/staff/1'] = { status: 409, body: { error: 'conflict' } }
    await expect(mod.api('/staff/1', { method: 'DELETE' })).rejects.toMatchObject({ status: 409 })
    expect(hooks.renderHook((p) => mod.useApi(p), '/staff').result().loading).toBe(true)
  })

  it('dedupes: two components asking for the same path make one request', async () => {
    server.answers['/programs'] = ok({ items: [] })
    const a = hooks.renderHook((p) => mod.useApi(p), '/programs')
    const b = hooks.renderHook((p) => mod.useApi(p), '/programs')
    await a.settle()
    await b.settle()
    expect(gets('/programs')).toBe(1)
    expect(b.result().data).toEqual({ items: [] })
  })

  it('cached data expires after MAX_AGE_MS', async () => {
    const cache = await import('./api-cache.js')
    let now = 0
    cache.setClock(() => now)
    server.answers['/ledger/summary'] = ok({ members: 1 })
    const first = hooks.renderHook((p) => mod.useApi(p), '/ledger/summary')
    await first.settle()
    first.unmount()
    now = cache.MAX_AGE_MS + 1
    expect(hooks.renderHook((p) => mod.useApi(p), '/ledger/summary').result()).toMatchObject({ data: null, loading: true })
    cache.setClock(null)
  })

  it('reload() always refetches and reports loading', async () => {
    server.answers['/staff'] = ok({ items: [1] })
    const h = hooks.renderHook((p) => mod.useApi(p), '/staff')
    await h.settle()
    server.hold = true
    h.result().reload()
    h.rerender()
    expect(h.result()).toMatchObject({ loading: true, data: { items: [1] } })
    expect(gets('/staff')).toBe(2)
    server.answers['/staff'] = ok({ items: [1, 2] })
    for (const answer of server.pending) answer()
    await h.settle()
    expect(h.result()).toMatchObject({ loading: false, data: { items: [1, 2] } })
  })

  it('a failed first load reports the error and no data', async () => {
    server.answers['/members'] = { status: 500, body: { error: 'internal' } }
    const h = hooks.renderHook((p) => mod.useApi(p), '/members')
    await h.settle()
    expect(h.result()).toMatchObject({ data: null, loading: false })
    expect(h.result().error).toMatchObject({ status: 500, code: 'internal' })
  })

  it('a failed background refresh keeps the cached data and reports the error', async () => {
    server.answers['/members'] = ok({ items: [1] })
    const first = hooks.renderHook((p) => mod.useApi(p), '/members')
    await first.settle()
    first.unmount()
    server.answers['/members'] = { status: 0, body: null }
    vi.mocked(fetch).mockImplementationOnce(async () => {
      throw new TypeError('offline')
    })
    const again = hooks.renderHook((p) => mod.useApi(p), '/members')
    await again.settle()
    expect(again.result().data).toEqual({ items: [1] })
    expect(again.result().error).toMatchObject({ code: 'network_error' })
  })

  it('{ fresh: true } never shows the cached copy', async () => {
    server.answers['/members/7'] = ok({ balance: 10 })
    const first = hooks.renderHook((p) => mod.useApi(p), '/members/7')
    await first.settle()
    first.unmount()
    const h = hooks.renderHook((p) => mod.useApi(p, { fresh: true }), '/members/7')
    expect(h.result()).toMatchObject({ data: null, loading: true })
    await h.settle()
    expect(h.result().data).toEqual({ balance: 10 })
  })

  it('unmounting aborts the request', async () => {
    server.hold = true
    const h = hooks.renderHook((p) => mod.useApi(p), '/activity')
    h.unmount()
    expect(server.calls[0].signal.aborted).toBe(true)
  })

  it('switching to a path seen before shows its cached data at once', async () => {
    server.answers['/members?offset=0'] = ok({ page: 1 })
    server.answers['/members?offset=25'] = ok({ page: 2 })
    const h = hooks.renderHook((p) => mod.useApi(p), '/members?offset=0')
    await h.settle()
    h.rerender('/members?offset=25')
    await h.settle()
    h.rerender('/members?offset=0')
    expect(h.result()).toMatchObject({ data: { page: 1 }, loading: false })
  })

  it('a session change empties the cache', async () => {
    const cache = await import('./api-cache.js')
    cache.setCacheScope('t1:u1:owner')
    server.answers['/members'] = ok({ items: ['t1'] })
    const first = hooks.renderHook((p) => mod.useApi(p), '/members')
    await first.settle()
    first.unmount()
    cache.setCacheScope('t2:u9:cashier')
    expect(hooks.renderHook((p) => mod.useApi(p), '/members').result()).toMatchObject({ data: null, loading: true })
  })
})
