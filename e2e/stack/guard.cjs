// Loaded into the server (node --require): any connection outside this machine is refused and written to .state/blocked.jsonl.
const fs = require('node:fs'), path = require('node:path'), net = require('node:net')
const note = (row) => { try { fs.appendFileSync(path.join(process.env.E2E_STATE, 'blocked.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...row }) + '\n') } catch {} }
const local = (h) => !h || h === 'localhost' || h.endsWith('.localhost') || ['::1', '[::1]', '::', '0.0.0.0'].includes(h) || /^127\./.test(h)
const connect = net.Socket.prototype.connect
net.Socket.prototype.connect = function (...args) {
  let o = args[0]; if (Array.isArray(o)) o = o[0]
  const host = o && typeof o === 'object' ? (o.path ? null : o.host) : /^\d+$/.test(String(o)) && typeof args[1] === 'string' ? args[1] : null
  if (local(host)) return connect.apply(this, args)
  note({ via: 'socket', host })
  process.nextTick(() => this.destroy(Object.assign(new Error(`blocked by the test environment: ${host}`), { code: 'ECONNREFUSED' })))
  return this
}
const real = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const u = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url)
  if (local(u.hostname)) return real(input, init)
  note({ via: 'fetch', host: u.hostname, path: u.pathname })
  throw Object.assign(new TypeError('fetch failed'), { cause: new Error(`blocked by the test environment: ${u.hostname}`) })
}
