import { existsSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import express from 'express'
import helmet from 'helmet'
import { bearerToken, loadSession, readCookie, requireAuth, SESSION_COOKIE } from './auth.js'
import { createBilling } from './billing.js'
import { createRemoteBilling } from './billing-remote.js'
import { acceptForwarded } from './forwarder.js'
import { installHqAdmin } from './hq-admin.js'
import { errorHandler, HttpError, rejectMalformedPath } from './http.js'
import { liveUpdateHandler } from './live-update.js'
import { createPagerCounter } from './pager-counter.js'
import { createPagerOffer, installPagerOffer, pagerOfferRoutes } from './pager-offer.js'
import { createPagerPlan } from './pager-plan.js'
import { installLoyaltyPosBridge } from './pos-bridge/install.mjs'
import { installPosLoyalty } from './pos-bridge/loyalty.mjs'
import { installPosNative, posLinkAuth } from './pos-bridge/native.mjs'
import authRoutes from './routes/auth.js'
import billingRoutes from './routes/billing.js'
import brandingRoutes from './routes/branding.js'
import campaignRoutes from './routes/campaigns.js'
import giftCardRoutes from './routes/giftcards.js'
import ledgerRoutes from './routes/ledger.js'
import memberRoutes from './routes/members.js'
import pagerRoutes from './routes/pager.js'
import programRoutes from './routes/programs.js'
import staffRoutes from './routes/staff.js'
import stampRoutes from './routes/stamps.js'
import { appleWebService, publicRoutes } from './routes/wallet.js'
import { loadPrerendered, renderShell, verificationTags } from './seo.js'
import { installSocialLogin } from './social-login.js'
import { createWallet } from './wallet/index.js'

export const VERSION = '0.2.0'
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/* CSRF defence for cookie sessions: a cross-site form cannot send
   application/json without a CORS preflight, and any browser-supplied Origin
   must be ours. Bearer-token requests (native app) carry no ambient
   credentials, so they are not CSRF-able; the app's own webview origin is
   accepted for them and for its sign-in calls. */
function csrfGuard(config) {
  return (req, _res, next) => {
    if (SAFE_METHODS.has(req.method)) return next()
    if (!req.is('application/json')) throw new HttpError(415, 'json_required')
    const origin = req.get('origin')
    if (!origin || config.allowedOrigins.has(origin) || origin === `${req.protocol}://${req.get('host')}`) return next()
    const nativeApp = config.mobileOrigins.has(origin) && !readCookie(req, SESSION_COOKIE) && (bearerToken(req) || req.get('x-mp-client') === 'mobile')
    if (nativeApp) return next()
    throw new HttpError(403, 'origin_not_allowed')
  }
}

/* CORS only for the native app's webview origins — never credentialed. */
function mobileCors(config) {
  return (req, res, next) => {
    const origin = req.get('origin')
    if (!origin || !config.mobileOrigins.has(origin)) return next()
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, idempotency-key, x-mp-client')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
    res.setHeader('Access-Control-Max-Age', '600')
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    next()
  }
}

/* Write freeze of the Frankfurt move (MIRQAM_READ_ONLY=1, runtime-mode.js):
   reads keep working, every write gets 503 `maintenance` (the database
   session is read only as well). The live-update check is a read. */
function readOnlyGuard(config) {
  return (req, res, next) => {
    if (!config.readOnly || SAFE_METHODS.has(req.method) || req.path === '/api/mobile/live-update' || !req.path.startsWith('/api/')) return next()
    res.setHeader('Retry-After', '300')
    res.setHeader('Cache-Control', 'no-store')
    res.status(503).json({ error: 'maintenance' })
  }
}

export function createApp({ db, config }) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', config.trustProxy)
  // Requests relayed by the old service's forwarder (forwarder.js) arrive as if sent directly.
  app.use(acceptForwarded(config))
  app.use(
    helmet({
      xFrameOptions: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/d6/7d/0b/d67d0b97-e140-544f-ca06-32ebfa3b04cd/1-dashboard.png/460x1022bb.webp'],
          connectSrc: ["'self'"],
          frameAncestors: ["'self'", 'https://pos.mirqam.sa'],
          formAction: ["'self'"],
          upgradeInsecureRequests: config.production ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  )

  // `GET /%c0` and friends: 400, never a 500 from the router or the static file server.
  app.use(rejectMalformedPath)

  // Permit GA4 and the consented Google Ads conversion tag only on public documents;
  // authenticated routes retain the original CSP.
  const adsHosts = 'https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://pagead2.googlesyndication.com'
  app.use((req, res, next) => {
    if (req.path === '/' || /^\/blog\/[a-z0-9-]+\.html$/.test(req.path)) {
      const landingImage = req.path === '/' ? ' https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/d6/7d/0b/d67d0b97-e140-544f-ca06-32ebfa3b04cd/1-dashboard.png/460x1022bb.webp' : ''
      const policy = String(res.getHeader('Content-Security-Policy') || '')
        .replace(/script-src ([^;]+)/, `$& https://www.googletagmanager.com ${adsHosts}`)
        .replace(
          /connect-src ([^;]+)/,
          `$& https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com ${adsHosts} https://google.com https://www.google.sa`,
        )
        .replace(/img-src ([^;]+)/, `$&${landingImage} https://www.googletagmanager.com https://*.google-analytics.com ${adsHosts} https://google.com https://www.google.sa`)
        .replace(/default-src ([^;]+)/, "$&; frame-src 'self' https://td.doubleclick.net")
      res.setHeader('Content-Security-Policy', policy)
    }
    next()
  })

  // Consented marketing SDKs are scoped to editorial HTML; account and API routes keep the strict policy.
  app.use((req, res, next) => {
    if (/^\/blog\/[a-z0-9-]+\.html$/.test(req.path)) {
      const policy = String(res.getHeader('Content-Security-Policy') || '')
        .replace(
          /script-src ([^;]+)/,
          '$& https://www.clarity.ms https://scripts.clarity.ms https://analytics.tiktok.com https://anlytics-ipv6.tiktokw.us https://sc-static.net https://tr.snapchat.com https://connect.facebook.net',
        )
        .replace(
          /connect-src ([^;]+)/,
          '$& https://*.clarity.ms https://analytics.tiktok.com https://anlytics-ipv6.tiktokw.us https://sc-static.net https://tr.snapchat.com https://www.facebook.com',
        )
        .replace(
          /img-src ([^;]+)/,
          '$& https://*.clarity.ms https://c.bing.com https://analytics.tiktok.com https://anlytics-ipv6.tiktokw.us https://tr.snapchat.com https://www.facebook.com',
        )
      res.setHeader('Content-Security-Policy', policy)
    }
    next()
  })

  app.get('/api/health', async (_req, res) => {
    try {
      await db.query('SELECT 1')
      res.json({ ok: true, version: VERSION, db: db.kind, ...(config.readOnly ? { readOnly: true } : {}) })
    } catch {
      res.status(503).json({ ok: false, error: 'db_unavailable' })
    }
  })

  app.use(readOnlyGuard(config))

  const wallet = createWallet({ db, config })
  // Apple Wallet devices call this directly and authenticate with per-pass tokens.
  app.use('/api/wallet/apple', appleWebService({ db, config, wallet }))
  // Live updates of the Points Business app's screens (no session: the app asks before sign-in).
  app.post('/api/mobile/live-update', express.json({ limit: '16kb' }), liveUpdateHandler(config))

  // Unified billing service when configured; the legacy direct-Moyasar flow otherwise.
  const billing = config.billingUrl ? createRemoteBilling({ db, config, HttpError }) : createBilling({ db, config })
  // The scheduler in server.js reads the billing service (and the wallet, for the deletion sweep) from here.
  app.locals.billing = billing
  // Mirqam Pager plan: its own subscription (billing sub-account) that switches the POS `pager` product on.
  const pager = createPagerPlan({ db, config, billing })
  app.locals.pager = pager
  app.locals.wallet = wallet
  // Employee/referral attribution outbox of direct-Moyasar checkouts keeps draining after the switch.
  app.locals.commerceBilling = billing.remote ? createBilling({ db, config }) : billing
  // Signed entitlement updates from mirqam-billing. Raw body: the signature covers the exact bytes.
  app.post('/api/billing/hooks', express.text({ type: '*/*', limit: '256kb' }), async (req, res, next) => {
    try {
      if (!billing.remote) throw new HttpError(404, 'not_found')
      await billing.hook(typeof req.body === 'string' ? req.body : '', req.get('x-mirqam-signature'))
      res.json({ ok: true })
    } catch (err) {
      next(err)
    }
  })

  // Logo uploads carry a base64 PNG, so they get a larger body limit than the rest of the API.
  app.use(
    '/api/branding',
    mobileCors(config),
    express.json({ limit: '600kb' }),
    csrfGuard(config),
    loadSession(db),
    billing.gate(),
    brandingRoutes({ db, wallet }),
  )
  // Custom stamp artwork is a small base64 PNG: its own body limit, like logos.
  app.use(
    '/api/program-stamps',
    mobileCors(config),
    express.json({ limit: '128kb' }),
    csrfGuard(config),
    loadSession(db),
    posLinkAuth(db),
    billing.gate(),
    stampRoutes({ db, wallet }),
  )
  installSocialLogin(app, { db, config })
  app.use('/api', mobileCors(config), express.json({ limit: '64kb' }), csrfGuard(config), loadSession(db), posLinkAuth(db))
  installPosNative({ app, db })
  installLoyaltyPosBridge({ app, db, config, billing })
  installPosLoyalty({ app, db, billing, wallet })
  installHqAdmin(app, { db, config, wallet })
  // The customer pager page joins a program here, server to server from the POS API (pager-offer.js).
  const pagerOffer = createPagerOffer({ db, config, billing, wallet })
  installPagerOffer({ app, offer: pagerOffer })
  app.use('/api', billing.gate())
  app.use('/api/public', publicRoutes({ db, wallet }))
  app.get('/api/wallet/status', requireAuth, (_req, res) => res.json(wallet.status()))
  app.use('/api/billing', billingRoutes(billing, { db, pager }))
  // The pager counter inside Loyalty (pager-counter.js); outside the loyalty paywall like /billing.
  const pagerCounter = createPagerCounter({ db, config, pager })
  app.use('/api/pager', pagerOfferRoutes({ offer: pagerOffer, counter: pagerCounter }))
  app.use('/api/pager', pagerRoutes(pagerCounter))
  app.use('/api/auth', authRoutes({ db, config, billing, wallet }))
  app.use('/api/programs', programRoutes({ db, wallet }))
  app.use('/api/members', memberRoutes({ db, wallet }))
  app.use('/api/ledger', ledgerRoutes({ db, wallet }))
  app.use('/api/campaigns', campaignRoutes({ db, wallet }))
  app.use('/api/gift-cards', giftCardRoutes({ db, config, wallet }))
  app.use('/api/staff', staffRoutes({ db }))
  app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }))

  // The Android app ships on Google Play; the old APK link points there.
  app.get('/downloads/mirqam-points.apk', (_req, res) => res.redirect(301, 'https://play.google.com/store/apps/details?id=sa.mirqam.points'))

  // Production: the API also serves the built console (one Render service, like the bot).
  if (existsSync(join(config.webDist, 'index.html'))) {
    // One address per page: the shell and the blog index have a canonical URL.
    app.get('/index.html', (_req, res) => res.redirect(301, '/'))
    app.get(['/blog', '/blog/'], (_req, res) => res.redirect(301, '/blog/index.html'))
    // Blog articles are static files; they only need the verification tags, when configured.
    const verification = verificationTags(config)
    if (verification) {
      app.get(/^\/blog\/[a-z0-9-]+\.html$/, (req, res, next) => {
        const file = join(config.webDist, req.path)
        if (!existsSync(file)) return next()
        res.setHeader('Cache-Control', 'no-cache')
        res.type('html').send(readFileSync(file, 'utf8').replace('</head>', () => `${verification}</head>`))
      })
    }
    // dist/prerender holds the public pages' build-time markup: server input for seo.js, never
    // a document of its own. Checked on the decoded, normalized path, as the static server resolves it.
    const serveStatic = express.static(config.webDist, { index: false, maxAge: '1h', setHeaders: immutableAssets })
    const isPrerenderPath = (req) => /^\/prerender(\/|$)/.test(posix.normalize(decodeURIComponent(req.path)))
    app.use((req, res, next) => (isPrerenderPath(req) ? next() : serveStatic(req, res, next)))
    // Every other path gets the console's shell with per-route <head>, noindex or a real 404 (seo.js).
    const shell = readFileSync(join(config.webDist, 'index.html'), 'utf8')
    const prerendered = loadPrerendered(config.webDist)
    app.get('/{*splat}', (req, res) => {
      const { status, robots, html, location } = renderShell(shell, req.path, config, prerendered)
      if (location) return res.redirect(status, location + req.url.slice(req.path.length))
      res.setHeader('Cache-Control', 'no-cache')
      if (robots) res.setHeader('X-Robots-Tag', robots)
      res.status(status).type('html').send(html)
    })
  }

  app.use(errorHandler)
  return app
}

function immutableAssets(res, path) {
  if (/[\\/]assets[\\/]/.test(path)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
}
