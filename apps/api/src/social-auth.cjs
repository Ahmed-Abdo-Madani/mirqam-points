'use strict'
// Shared server-only OAuth implementation. No provider tokens reach the browser.
// The same file runs in Mohasbi, Bot, Loyalty and Aqar: change it in all four.
const { randomBytes, createHash, createPublicKey, verify, timingSafeEqual } = require('node:crypto')
const random = () => randomBytes(32).toString('base64url')
const digest = (s) => createHash('sha256').update(String(s)).digest('base64url')
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
const normalizedEmail = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : '')
const validEmail = (v) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const fail = (code = 'social_failed', status = 400) => Object.assign(new Error(code), { code, status })
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const publicMessages = {
  social_failed: 'لم يكتمل الدخول. أعد المحاولة.',
  social_unavailable: 'الدخول بهذا المزوّد غير متاح الآن.',
  social_email_unverified: 'أكمل توثيق بريدك لدى المزوّد أولاً.',
  social_email_proof: 'هذا البريد ليس مُدارًا بواسطة Google. أنشئ حسابك بالبريد الإلكتروني أولًا، ثم استخدم Google وأكّد كلمة مرور مرقام مرة واحدة لربط الحساب.',
  social_conflict: 'تعذر الربط التلقائي. ادخل إلى حسابك الحالي وتواصل مع الدعم؛ لم ننشئ حسابًا آخر.',
  social_denied: 'الحساب غير متاح للدخول.',
  social_password: 'كلمة المرور غير صحيحة. أعد المحاولة أو استخدم استعادة كلمة المرور.',
  social_expired: 'انتهت محاولة الدخول. ابدأ مرة أخرى.',
  social_phone: 'أدخل رقم جوال صحيحًا، مثل 05XXXXXXXX.',
  social_name: 'اكتب اسمك (حرفان على الأقل).',
  social_browser: 'Google لا يسمح بالدخول من داخل هذا التطبيق. افتح الصفحة في Safari أو Chrome ثم أعد المحاولة.',
  social_capacity: 'محاولات كثيرة. حاول بعد قليل.',
}
const englishMessages = { social_phone: 'Enter a valid mobile number, such as 05XXXXXXXX.', social_name: 'Enter your name (at least 2 characters).' }
const STYLE =
  'body{font-family:system-ui,sans-serif;background:#f4f7f9;color:#112c46;margin:0;padding:24px;line-height:1.8}main{max-width:440px;margin:6vh auto;background:white;border:1px solid #dce4e9;border-radius:20px;padding:28px}h1{font-size:1.5rem;margin:0 0 8px;line-height:1.4}input,button,.open{box-sizing:border-box;width:100%;min-height:48px;padding:12px;font:inherit;margin-top:6px;border-radius:10px;border:1px solid #8a9ba8;background:white;color:inherit}input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #0a7d84;outline-offset:2px}button,.open{margin-top:20px;background:#112c46;color:white;cursor:pointer;font-weight:700;display:block;text-align:center;text-decoration:none}a{color:#087f86}label{display:block;margin-top:14px;font-weight:600}small{font-weight:400;color:#4d6273}fieldset{border:0;padding:0;margin:14px 0 0}legend{font-weight:600;padding:0}.choice{display:flex;align-items:center;gap:10px;font-weight:400;margin-top:6px;padding:8px 12px;border:1px solid #dce4e9;border-radius:10px}.choice input{width:20px;min-height:20px;height:20px;margin:0;padding:0;accent-color:#112c46}.who{background:#eef5f6;border-radius:10px;padding:8px 12px;overflow-wrap:anywhere}.error{color:#a5281b;margin:10px 0 0}.error:empty{display:none}'
function page(title, content, back, lang = 'ar') {
  const en = lang === 'en'
  return (
    '<!doctype html><html lang="' +
    (en ? 'en' : 'ar') +
    '" dir="' +
    (en ? 'ltr' : 'rtl') +
    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escapeHtml(title) +
    (en ? ' | Mirqam' : ' | مرقام') +
    '</title><style>' +
    STYLE +
    '</style><main><p>' +
    (en ? 'Mirqam' : 'مرقام') +
    '</p><h1>' +
    escapeHtml(title) +
    '</h1>' +
    content +
    '<p><a href="' +
    escapeHtml(back) +
    '">' +
    (en ? 'Back to sign in' : 'العودة إلى تسجيل الدخول') +
    '</a></p></main></html>'
  )
}
// Google refuses sign-in inside another app's browser (disallowed_useragent), which is where
// Instagram, Snapchat and TikTok open an ad. Android marks a web view "; wv)"; on an iPhone it has no "Safari/".
function embeddedBrowser(ua) {
  ua = String(ua || '')
  const android = /Android/.test(ua),
    ios = /iPhone|iPad|iPod/.test(ua)
  const inside =
    /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Snapchat|musical_ly|BytedanceWebview|TikTok|Twitter|LinkedInApp|MirqamNative/i.test(ua) ||
    (android && /; wv\)/.test(ua)) ||
    (ios && /AppleWebKit/.test(ua) && !/Safari\//.test(ua))
  return inside ? { os: android ? 'android' : ios ? 'ios' : 'other', own: /MirqamNative/.test(ua) } : null
}
// What the visitor came with (an ad's offer, the trade, the page language), kept through Google and back.
const CONTEXT = ['lang', 'offer', 'trade']
const contextOf = (query) => Object.fromEntries(CONTEXT.map((k) => [k, query.get(k)]).filter(([, v]) => v && /^[A-Za-z0-9_-]{1,40}$/.test(v)))
function createSocialAuth({
  env = process.env,
  origin,
  base = '/api/auth/social',
  loginPath = '/auth',
  successPath = '/app',
  resolve,
  startSession,
  phoneNote = '',
  phoneNoteEn = '',
  trades = [],
  fetcher = fetch,
  clock = Date.now,
  limit = 2000,
}) {
  origin = new URL(origin).origin
  const secure = origin.startsWith('https://'),
    cookieName = (secure ? '__Host-' : '') + 'mirqam-social'
  const flows = new Map()
  let keys = [],
    keysUntil = 0,
    lastKeysAttempt = 0
  const config = {
    google: { id: env.SOCIAL_GOOGLE_CLIENT_ID, secret: env.SOCIAL_GOOGLE_CLIENT_SECRET },
    github: { id: env.SOCIAL_GITHUB_CLIENT_ID, secret: env.SOCIAL_GITHUB_CLIENT_SECRET },
  }
  const enabled = (p) =>
    (env.NODE_ENV !== 'production' || secure) &&
    env.SOCIAL_LOGIN_ENABLED === 'true' &&
    (p !== 'github' || env.SOCIAL_GITHUB_ENABLED === 'true') &&
    !!(config[p]?.id && config[p]?.secret)
  const providers = () => ['google', 'github'].filter(enabled)
  // The link that leaves the in-app browser and starts Google in the phone's own one.
  function outside(browser, context) {
    if (!secure || browser.own || browser.os === 'other') return null
    const query = new URLSearchParams(context).toString(),
      target = new URL(origin + base + '/google' + (query ? '?' + query : ''))
    return browser.os === 'android'
      ? 'intent://' + target.host + target.pathname + target.search + '#Intent;scheme=https;package=com.android.chrome;end'
      : 'x-safari-' + target.href
  }
  const prune = () => {
    for (const [k, v] of flows) if (v.expires <= clock()) flows.delete(k)
  }
  function put(row, ttl = 600000) {
    prune()
    if (flows.size >= limit) throw fail('social_capacity', 429)
    const key = random()
    flows.set(digest(key), { ...row, expires: clock() + ttl })
    return key
  }
  const cookie = (req) =>
    (req.headers.cookie || '')
      .split(';')
      .map((x) => x.trim())
      .find((x) => x.startsWith(cookieName + '='))
      ?.slice(cookieName.length + 1) || ''
  function setCookie(res, value, maxAge = 600) {
    const header = cookieName + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + maxAge + (secure ? '; Secure' : '')
    const prior = res.getHeader('Set-Cookie')
    res.setHeader('Set-Cookie', [...(Array.isArray(prior) ? prior : prior ? [prior] : []), header])
  }
  function take(req, key, kind) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(key || '')) throw fail('social_expired')
    const id = digest(key),
      row = flows.get(id)
    if (!row || row.expires <= clock() || row.kind !== kind || !same(row.binding, digest(cookie(req)))) throw fail('social_expired')
    flows.delete(id)
    return row
  }
  // same-origin, not no-referrer: with no-referrer browsers post these pages' forms with «Origin: null», which the check below refuses.
  function headers(res) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  }
  function html(res, status, body) {
    headers(res)
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(body)
  }
  function json(res, status, data) {
    headers(res)
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(data))
  }
  function redirect(res, to) {
    headers(res)
    res.writeHead(303, { Location: to })
    res.end()
  }
  async function request(url, options = {}) {
    const r = await fetcher(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(12000) })
    if (!r.ok) throw fail()
    const text = await r.text()
    if (text.length > 1000000) throw fail()
    try {
      return JSON.parse(text)
    } catch {
      throw fail()
    }
  }
  async function googleIdentity(token, nonce) {
    if (typeof token !== 'string' || token.length > 20000) throw fail()
    const pieces = token.split('.')
    if (pieces.length !== 3) throw fail()
    let h, p
    try {
      h = JSON.parse(Buffer.from(pieces[0], 'base64url'))
      p = JSON.parse(Buffer.from(pieces[1], 'base64url'))
    } catch {
      throw fail()
    }
    if (h.alg !== 'RS256' || typeof h.kid !== 'string' || h.kid.length > 200) throw fail()
    if (clock() >= keysUntil || (!keys.some((k) => k.kid === h.kid) && clock() - lastKeysAttempt > 60000)) {
      lastKeysAttempt = clock()
      const jwks = await request('https://www.googleapis.com/oauth2/v3/certs')
      if (!Array.isArray(jwks.keys)) throw fail()
      keys = jwks.keys.filter((k) => k.kty === 'RSA' && k.use === 'sig' && k.alg === 'RS256')
      keysUntil = clock() + 3600000
    }
    const key = keys.find((k) => k.kid === h.kid)
    if (!key || !verify('RSA-SHA256', Buffer.from(pieces[0] + '.' + pieces[1]), createPublicKey({ key, format: 'jwk' }), Buffer.from(pieces[2], 'base64url')))
      throw fail()
    const now = Math.floor(clock() / 1000),
      aud = Array.isArray(p.aud) ? p.aud : [p.aud]
    if (
      !['https://accounts.google.com', 'accounts.google.com'].includes(p.iss) ||
      !aud.includes(config.google.id) ||
      (aud.length > 1 && p.azp !== config.google.id) ||
      (p.azp && p.azp !== config.google.id) ||
      !Number.isFinite(p.exp) ||
      p.exp <= now ||
      !Number.isFinite(p.iat) ||
      p.iat > now + 60 ||
      p.iat < now - 600 ||
      (p.nbf && p.nbf > now + 60) ||
      !same(p.nonce, nonce) ||
      typeof p.sub !== 'string' ||
      !p.sub ||
      p.sub.length > 255
    )
      throw fail()
    const email = normalizedEmail(p.email)
    if (p.email_verified !== true || !validEmail(email)) throw fail('social_email_unverified')
    // Google is not authoritative for non-Gmail addresses without an hd claim.
    const emailAuthoritative = email.endsWith('@gmail.com') || (typeof p.hd === 'string' && p.hd.length > 0)
    return {
      provider: 'google',
      subject: p.sub,
      email,
      name: typeof p.name === 'string' ? p.name.slice(0, 100) : email.split('@')[0],
      emailVerified: true,
      emailAuthoritative,
    }
  }
  async function exchange(provider, code, row) {
    const c = config[provider],
      redirect_uri = origin + base + '/' + provider + '/callback'
    const fields = { client_id: c.id, client_secret: c.secret, code, redirect_uri, code_verifier: row.verifier }
    if (provider === 'google') fields.grant_type = 'authorization_code'
    const token = await request(provider === 'google' ? 'https://oauth2.googleapis.com/token' : 'https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams(fields).toString(),
    })
    if (provider === 'google') return googleIdentity(token.id_token, row.nonce)
    if (typeof token.access_token !== 'string' || !token.access_token || token.error) throw fail()
    const headers = {
      Authorization: 'Bearer ' + token.access_token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Mirqam-Sign-In',
    }
    const [user, emails] = await Promise.all([request('https://api.github.com/user', { headers }), request('https://api.github.com/user/emails', { headers })])
    const primary = Array.isArray(emails) ? emails.find((e) => e.primary === true && e.verified === true) : null
    const email = normalizedEmail(primary?.email)
    if (!validEmail(email)) throw fail('social_email_unverified')
    if (!Number.isSafeInteger(user.id) || user.id <= 0) throw fail()
    return {
      provider: 'github',
      subject: String(user.id),
      email,
      name: String(user.name || user.login || email.split('@')[0]).slice(0, 100),
      emailVerified: true,
    }
  }
  async function formBody(req) {
    if (req.body && typeof req.body === 'object' && (Object.keys(req.body).length > 0 || req.readableEnded)) return req.body
    let text = ''
    for await (const chunk of req) {
      text += chunk
      if (text.length > 4096) throw fail()
    }
    if (String(req.headers['content-type'] || '').split(';')[0] === 'application/json') {
      let data
      try {
        data = JSON.parse(text)
      } catch {
        throw fail()
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw fail()
      return data
    }
    return Object.fromEntries(new URLSearchParams(text))
  }
  function proofPage(res, req, identity, attempt = 0, error = '') {
    const ticket = put({ kind: 'proof', binding: digest(cookie(req)), identity, attempt }, 300000)
    html(
      res,
      200,
      page(
        'اربط حسابك الحالي',
        '<p>وجدنا حسابًا بهذا البريد. أكّد كلمة مروره مرة واحدة لحماية حسابك القديم؛ بعدها تقدر تدخل مباشرة بواسطة Google أو GitHub. لن يتم إنشاء حساب آخر.</p><p role="alert">' +
          escapeHtml(error) +
          '</p><form method="post" action="' +
          base +
          '/proof"><input type="hidden" name="ticket" value="' +
          ticket +
          '"><label>كلمة مرور حساب مرقام<input name="password" type="password" autocomplete="current-password" required minlength="1" maxlength="200" autofocus></label><button type="submit">تأكيد وربط الحساب</button></form>',
        loginPath,
      ),
    )
  }
  function detailsPage(res, req, identity, context, values = {}, attempt = 0, error = '') {
    const en = context.lang === 'en',
      t = (ar, english) => (en ? english : ar),
      binding = cookie(req)
    setCookie(res, binding, 1800)
    const ticket = put({ kind: 'details', binding: digest(binding), identity, context, attempt }, 1800000)
    const trade = trades.some((x) => x.value === values.trade) ? values.trade : trades[0]?.value
    const choices = trades.length
      ? '<fieldset><legend>' +
        t('وش نشاطك؟', 'What does your business do?') +
        '</legend>' +
        trades
          .map(
            (x) =>
              '<label class="choice"><input type="radio" name="trade" value="' +
              escapeHtml(x.value) +
              '"' +
              (x.value === trade ? ' checked' : '') +
              '>' +
              escapeHtml(en ? x.en : x.ar) +
              '</label>',
          )
          .join('') +
        '</fieldset>'
      : ''
    const note = t(phoneNote, phoneNoteEn || phoneNote)
    html(
      res,
      200,
      page(
        t('باقي خطوة واحدة', 'One step left'),
        '<p>' +
          t(
            'أخذنا اسمك وبريدك من حسابك. أضف رقم جوالك ويفتح حسابك.',
            'We took your name and email from your account. Add your mobile number to open your Mirqam account.',
          ) +
          '</p><p class="who" dir="ltr">' +
          escapeHtml(identity.email) +
          '</p><p class="error" role="alert">' +
          escapeHtml(error) +
          '</p><form method="post" action="' +
          base +
          '/details"><input type="hidden" name="ticket" value="' +
          ticket +
          '"><label>' +
          t('رقم الجوال', 'Mobile number') +
          '<input name="phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="05XXXXXXXX" maxlength="30" required autofocus value="' +
          escapeHtml(values.phone ?? '') +
          '"></label>' +
          (note ? '<small>' + escapeHtml(note) + '</small>' : '') +
          '<label>' +
          t('اسمك', 'Your name') +
          '<input name="name" autocomplete="name" minlength="2" maxlength="100" required value="' +
          escapeHtml(values.name ?? identity.name ?? '') +
          '"></label><label>' +
          t('اسم النشاط', 'Business name') +
          ' <small>' +
          t('(اختياري، وتقدر تغيّره لاحقًا)', '(optional, you can change it later)') +
          '</small><input name="business" autocomplete="organization" maxlength="100" value="' +
          escapeHtml(values.business ?? '') +
          '"></label>' +
          choices +
          '<button type="submit">' +
          t('افتح حسابي', 'Open my account') +
          '</button></form>',
        loginPath,
        context.lang,
      ),
    )
  }
  const field = (v) => (typeof v === 'string' ? v.trim().slice(0, 100) : '')
  async function finish(req, res, identity, proof, attempt = 0, context = {}, details) {
    let result
    try {
      result = await resolve(
        identity,
        proof,
        details && { ...details, ...(context.offer ? { offer: context.offer } : {}), ...(context.lang ? { lang: context.lang } : {}) },
      )
    } catch (e) {
      if (details && ['social_phone', 'social_name'].includes(e.code) && attempt < 9)
        return detailsPage(res, req, identity, context, details, attempt + 1, (context.lang === 'en' ? englishMessages : publicMessages)[e.code])
      if (e.code === 'social_password' && attempt < 4) return proofPage(res, req, identity, attempt + 1, publicMessages.social_password)
      throw e
    }
    if (result?.needsProof) return proofPage(res, req, identity, attempt)
    if (result?.needsDetails) return detailsPage(res, req, identity, context, { trade: context.trade })
    if (!result) throw fail('social_denied', 403)
    // Cookie based apps start their normal session. Bearer apps receive a short
    // browser-bound, single-use handoff instead of putting a token in a URL.
    const handoff = await startSession(req, res, result)
    if (res.writableEnded) return
    if (handoff) {
      const ticket = put({ kind: 'handoff', binding: digest(cookie(req)), result: handoff }, 60000)
      return redirect(res, loginPath + '?' + new URLSearchParams({ social: ticket, ...(context.offer ? { offer: context.offer } : {}) }))
    }
    setCookie(res, '', 0)
    return redirect(res, successPath)
  }
  async function handle(req, res) {
    const url = new URL(req.originalUrl || req.url, origin)
    if (!url.pathname.startsWith(base + '/')) return false
    try {
      headers(res)
      prune()
      if (url.pathname === base + '/providers' && req.method === 'GET') {
        const inside = embeddedBrowser(req.headers['user-agent']),
          list = providers(),
          link = inside && list.includes('google') ? outside(inside, contextOf(url.searchParams)) : null
        json(res, 200, { providers: inside ? list.filter((p) => p !== 'google') : list, ...(link ? { openInBrowser: link } : {}) })
        return true
      }
      if (req.method === 'POST') {
        if (req.headers.origin !== origin) throw fail('social_failed', 403)
        if (url.pathname === base + '/complete') {
          const b = await formBody(req),
            row = take(req, b.ticket, 'handoff')
          setCookie(res, '', 0)
          json(res, 200, row.result)
          return true
        }
        if (url.pathname === base + '/details') {
          const b = await formBody(req),
            row = take(req, b.ticket, 'details')
          await finish(req, res, row.identity, undefined, row.attempt, row.context, {
            phone: typeof b.phone === 'string' ? b.phone.slice(0, 30) : '',
            name: field(b.name),
            business: field(b.business),
            ...(trades.some((x) => x.value === b.trade) ? { trade: b.trade } : {}),
          })
          return true
        }
        if (url.pathname === base + '/proof') {
          const b = await formBody(req),
            row = take(req, b.ticket, 'proof')
          if (typeof b.password !== 'string' || b.password.length < 1 || b.password.length > 200) throw fail('social_password')
          await finish(req, res, row.identity, b.password, row.attempt)
          return true
        }
      }
      const match = url.pathname.slice(base.length).match(/^\/(google|github)(\/callback)?$/)
      if (!match || req.method !== 'GET') throw fail()
      const provider = match[1]
      if (!enabled(provider)) throw fail('social_unavailable', 503)
      if (!match[2]) {
        if (provider === 'google' && embeddedBrowser(req.headers['user-agent'])) throw fail('social_browser')
        const binding = random(),
          verifier = random(),
          nonce = random()
        setCookie(res, binding)
        const state = put({ kind: 'oauth', provider, binding: digest(binding), verifier, nonce, context: contextOf(url.searchParams) })
        const target = new URL(provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://github.com/login/oauth/authorize')
        target.search = new URLSearchParams({
          client_id: config[provider].id,
          redirect_uri: origin + base + '/' + provider + '/callback',
          response_type: 'code',
          scope: provider === 'google' ? 'openid email profile' : 'read:user user:email',
          state,
          code_challenge: digest(verifier),
          code_challenge_method: 'S256',
          ...(provider === 'google' ? { nonce, prompt: 'select_account' } : {}),
        }).toString()
        redirect(res, target.href)
        return true
      }
      const row = take(req, url.searchParams.get('state'), 'oauth')
      if (row.provider !== provider || url.searchParams.has('error')) throw fail()
      const code = url.searchParams.get('code')
      if (typeof code !== 'string' || code.length < 1 || code.length > 2048) throw fail()
      const identity = await exchange(provider, code, row)
      await finish(req, res, identity, undefined, 0, row.context)
      return true
    } catch (e) {
      const code = Object.hasOwn(publicMessages, e.code) ? e.code : 'social_failed'
      if ((req.originalUrl || req.url).split('?')[0] === base + '/complete') json(res, e.status || 400, { error: code })
      else html(res, e.status || 400, page('تعذّر إكمال الدخول', '<p>' + escapeHtml(publicMessages[code]) + '</p>', loginPath))
      return true
    }
  }
  return { handle, providers }
}
module.exports = { createSocialAuth, normalizedEmail, fail }
