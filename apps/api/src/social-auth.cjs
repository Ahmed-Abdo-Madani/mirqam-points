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
  social_failed: 'ما اكتمل الدخول. جرّب مرة ثانية.',
  social_unavailable: 'الدخول بهذه الطريقة غير متاح الآن. ادخل ببريدك وكلمة مرورك.',
  social_email_unverified: 'بريدك غير موثّق عند Google. وثّقه أولًا، ثم جرّب مرة ثانية.',
  social_email_proof: 'ما قدرنا نتأكد من هذا البريد عن طريق Google. افتح حسابك بالبريد وكلمة مرور، وبعدها اربطه بحساب Google.',
  social_conflict: 'هذا الحساب مرتبط بحساب Google ثاني. ادخل ببريدك وكلمة مرورك، أو تواصل معنا ونحلها لك.',
  social_denied: 'هذا الحساب موقوف أو ما له صلاحية دخول. تواصل معنا ونساعدك.',
  social_password: 'كلمة المرور غير صحيحة. جرّب مرة ثانية.',
  social_expired: 'انتهت مدة المحاولة. ابدأ من جديد، ما تاخذ دقيقة.',
  social_phone: 'اكتب رقم جوال صحيح، مثل 05XXXXXXXX.',
  social_name: 'اكتب اسمك (حرفان على الأقل).',
  social_browser: 'Google ما يسمح بالدخول من داخل هذا التطبيق. افتح الصفحة في Safari أو Chrome وجرّب مرة ثانية.',
  social_capacity: 'المحاولات كثيرة الآن. جرّب بعد دقائق.',
}
const englishMessages = {
  social_password: 'That password is not right. Try again.',
  social_phone: 'Enter a valid mobile number, such as 05XXXXXXXX.',
  social_name: 'Enter your name (at least 2 characters).',
}
// The look of the platforms' own sign-in pages: logo line, white card, Thmanyah display type, teal button.
const STYLE =
  '*{box-sizing:border-box}body{font-family:"Mirqam Thmanyah Display","Mirqam Thmanyah",system-ui,serif;font-weight:700;background:#f7faf9;color:#192640;margin:0;padding:0 16px 32px;line-height:1.7}.brand{display:flex;align-items:center;justify-content:center;gap:14px;height:86px;color:inherit;text-decoration:none;font-size:1.35rem}.brand img{width:53px;height:40px}.brand span{border-inline-start:1px solid #8fc4c4;padding-inline-start:14px}main{max-width:460px;margin:0 auto;background:#fff;border:1px solid #e0eae9;border-radius:28px;padding:22px 20px 24px}.emblem{display:block;width:44px;height:44px;color:#0b787b}h1,.brand span{font-feature-settings:"ss01"}h1,.lead{text-wrap:balance}h1{font-size:1.94rem;margin:8px 0 6px;line-height:1.35}h1 em{font-style:normal;color:#0b787b}.lead{font-size:1.12rem;color:#455b72;margin:0 0 16px}.who{display:flex;align-items:center;gap:10px;background:#eaf4f4;border-radius:13px;padding:10px 14px;margin:0 0 4px;font-size:1rem;overflow-wrap:anywhere}.who svg{width:20px;height:20px;flex:none}label{display:block;margin-top:16px;font-size:1.05rem}input,button{width:100%;min-height:50px;font:inherit}input{display:block;margin-top:6px;padding:10px 14px;font-size:1rem;border:1px solid #bdcfd6;border-radius:11px;background:#fff;color:inherit}input::placeholder{color:#66788a}input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid #0b787b;outline-offset:2px}button{margin-top:22px;border:0;border-radius:13px;background:#0b787b;color:#fff;font-size:1.12rem;cursor:pointer}button:hover{background:#096567}a{color:#0b787b;text-underline-offset:5px}small{display:block;margin-top:6px;font-size:.92rem;line-height:1.6;color:#455b72}label small{display:inline;margin:0}fieldset{border:0;padding:0;margin:18px 0 0}legend{padding:0;font-size:1.05rem}.choice{display:flex;align-items:center;gap:10px;min-height:48px;margin-top:8px;padding:8px 14px;font-size:1rem;border:1px solid #bdcfd6;border-radius:11px;cursor:pointer}.choice:has(:checked){border-color:#0b787b;background:#eaf4f4}.choice input{width:20px;height:20px;min-height:20px;flex:none;margin:0;padding:0;accent-color:#0b787b}.error{background:#fdf1ef;color:#a5281b;border-radius:11px;padding:10px 14px;margin:12px 0 0}.error:empty{display:none}.forgot{display:inline-block;padding:10px 0 0}.back{margin:10px 0 0;text-align:center}.back a{display:inline-block;padding:10px}'
const EMBLEM =
  '<svg class="emblem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"/></svg>'
const GOOGLE =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 32 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>'
const PROVIDER = { google: 'Google', github: 'GitHub' }
const who = (identity) => '<p class="who" dir="ltr">' + (identity.provider === 'google' ? GOOGLE : '') + '<span>' + escapeHtml(identity.email) + '</span></p>'
// «title» may hold one <em> with the platform's name; everything a visitor typed is escaped before it gets here.
function page(brand, title, content, back, lang = 'ar') {
  const en = lang === 'en',
    name = (en ? brand.nameEn : brand.name) || ''
  return (
    '<!doctype html><html lang="' +
    (en ? 'en' : 'ar') +
    '" dir="' +
    (en ? 'ltr' : 'rtl') +
    '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f7faf9"><title>' +
    title.replace(/<[^>]+>/g, '') +
    (en ? ' | Mirqam' : ' | مرقام') +
    '</title>' +
    (brand.font ? '<link rel="preload" href="' + escapeHtml(brand.font) + '" as="font" type="font/woff2" crossorigin>' : '') +
    '<style>' +
    (brand.font
      ? '@font-face{font-family:"Mirqam Thmanyah Display";src:url("' + escapeHtml(brand.font) + '") format("woff2");font-weight:400 900;font-display:swap}'
      : '') +
    STYLE +
    '</style><a class="brand" href="/">' +
    (brand.logo ? '<img src="' + escapeHtml(brand.logo) + '" alt="' + (en ? 'Mirqam' : 'مرقام') + '" width="53" height="40">' : en ? 'Mirqam' : 'مرقام') +
    (name ? '<span>' + escapeHtml(name) + '</span>' : '') +
    '</a><main>' +
    EMBLEM +
    '<h1>' +
    title +
    '</h1>' +
    content +
    '<p class="back"><a href="' +
    escapeHtml(back) +
    '">' +
    (en ? 'Back to sign in' : 'ارجع لتسجيل الدخول') +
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
  forgotPath = '',
  successPath = '/app',
  brand = {},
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
  const inBrand = (en) => '<em>' + escapeHtml(en ? ('Mirqam ' + (brand.nameEn || '')).trim() : ('مرقام ' + (brand.name || '')).trim()) + '</em>'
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
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    )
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
  function proofPage(res, req, identity, context = {}, attempt = 0, error = '') {
    const en = context.lang === 'en',
      t = (ar, english) => (en ? english : ar),
      via = PROVIDER[identity.provider]
    const ticket = put({ kind: 'proof', binding: digest(cookie(req)), identity, context, attempt }, 300000)
    html(
      res,
      200,
      page(
        brand,
        t('عندك حساب في ', 'You already have an account in ') + inBrand(en),
        '<p class="lead">' +
          t(
            'اكتب كلمة مرورك مرة واحدة عشان نتأكد إنه حسابك. بعدها تدخل بحساب ' + via + ' على طول.',
            'Enter your password once so we know the account is yours. After that, ' + via + ' signs you straight in.',
          ) +
          '</p>' +
          who(identity) +
          '<p class="error" role="alert">' +
          escapeHtml(error) +
          '</p><form method="post" action="' +
          base +
          '/proof"><input type="hidden" name="ticket" value="' +
          ticket +
          '"><label>' +
          t('كلمة المرور', 'Password') +
          '<input name="password" type="password" dir="ltr" autocomplete="current-password" required minlength="1" maxlength="200" autofocus></label>' +
          (forgotPath ? '<a class="forgot" href="' + escapeHtml(forgotPath) + '">' + t('نسيت كلمة المرور؟', 'Forgot your password?') + '</a>' : '') +
          '<button type="submit">' +
          t('ادخل واربط الحساب', 'Sign in and link') +
          '</button></form>',
        loginPath,
        context.lang,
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
        brand,
        t('حيّاك في ', 'Welcome to ') + inBrand(en),
        '<p class="lead">' +
          t('باقي خطوة واحدة: اكتب رقم جوالك وحسابك جاهز.', 'One step left: add your mobile number and your account is ready.') +
          '</p>' +
          who(identity) +
          '<p class="error" role="alert">' +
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
          t('(اختياري، وتقدر تغيّره بعدين)', '(optional, you can change it later)') +
          '</small><input name="business" autocomplete="organization" maxlength="100" value="' +
          escapeHtml(values.business ?? '') +
          '"></label>' +
          choices +
          '<button type="submit">' +
          t('ابدأ الآن', 'Get started') +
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
      if (e.code === 'social_password' && attempt < 4)
        return proofPage(res, req, identity, context, attempt + 1, (context.lang === 'en' ? englishMessages : publicMessages).social_password)
      throw e
    }
    if (result?.needsProof) return proofPage(res, req, identity, context, attempt)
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
          await finish(req, res, row.identity, b.password, row.attempt, row.context)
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
      else html(res, e.status || 400, page(brand, 'ما اكتمل الدخول', '<p class="lead">' + escapeHtml(publicMessages[code]) + '</p>', loginPath))
      return true
    }
  }
  return { handle, providers }
}
module.exports = { createSocialAuth, normalizedEmail, fail }
