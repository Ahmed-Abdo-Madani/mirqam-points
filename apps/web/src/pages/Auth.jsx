import { Button, Field, Input } from '@mirqam/ui'
import { PAGER_TRIAL_DAYS } from '@mirqam-points/shared'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { LocaleToggle } from '../components/AppShell.jsx'
import DevicePreview from '../components/DevicePreview.jsx'
import { GoogleMark } from '../components/GoogleMark.jsx'
import StudioBrand from '../components/StudioBrand.jsx'
import StudioIcon from '../components/StudioIcon.jsx'
import { useErrorText, useI18n } from '../i18n/index.jsx'
import { api } from '../lib/api.js'
import { authLanding, authProduct, forgetLanding, rememberLanding } from '../lib/auth-landing.js'
import { PURCHASES_IN_APP, REGISTRATION_IN_APP } from '../lib/platform.js'
import { useSession } from '../lib/session.jsx'

function fieldErrors(err, t) {
  const out = {}
  for (const d of err?.body?.details ?? []) out[d.path] ??= t(`validation.${d.path}`)
  return out
}

export default function Auth({ mode }) {
  const { t, locale } = useI18n()
  const errorText = useErrorText()
  const session = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ email: '', password: '', name: '', businessName: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [providers, setProviders] = useState([])
  // Inside Instagram, Snapchat or TikTok Google refuses sign-in: this link opens it in the phone's browser.
  const [outside, setOutside] = useState(null)
  useEffect(() => {
    fetch(`/api/auth/social/providers?lang=${locale}`)
      .then((r) => r.json())
      .then((d) => {
        setProviders(d.providers || [])
        setOutside(/^(intent|x-safari-https):\/\//.test(d.openInBrowser || '') ? d.openInBrowser : null)
      })
      .catch(() => {})
  }, [locale])
  const register = mode === 'register'
  // A new sign-in attempt starts here: a landing kept by an earlier, abandoned social sign-in must not
  // decide where this one lands (an explicit ?next or ?product does). The native social hand-off comes
  // back to this page with ?social=, and keeps it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per visit.
  useEffect(() => {
    if (!params.has('social')) forgetLanding()
  }, [])
  // ?product=pager: a Mirqam Pager sign-up (mirqam.sa, pos.mirqam.sa). The pager plan lives in Billing,
  // which the iOS app does not offer, so there it falls back to the dashboard.
  const pager = authProduct(params) === 'pager'
  const landing = (() => {
    const to = authLanding(params)
    return !PURCHASES_IN_APP && to.startsWith('/app/billing') ? '/app' : to
  })()
  const pk = (key) => (pager ? `auth.pager.${key}` : `auth.${key}`)
  const days = { days: PAGER_TRIAL_DAYS }
  const titleKey = pk(register ? 'registerTitle' : 'loginTitle')
  const subtitleKey = pk(register ? 'registerSubtitle' : 'loginSubtitle')
  // Keep ?product and ?next when switching between sign-up and sign-in.
  const query = params.toString() ? `?${params.toString()}` : ''

  if (register && !REGISTRATION_IN_APP) return <Navigate to="/login" replace />

  if (session.status === 'auth') return <Navigate to={landing} replace />

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const fields = fieldErrors(error, t)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const me = register
        ? await api('/auth/register', { method: 'POST', body: { ...form, locale } })
        : await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } })
      session.signedIn(me)
      navigate(landing, { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="st st-gate gate">
      <section className="gate-side">
        <div className="between">
          <Link to="/" aria-label={t('site.name')}>
            <StudioBrand label={t(pager ? 'nav.pager' : 'site.label')} alt={t('site.name')} />
          </Link>
          <div className="prefs">
            <LocaleToggle />
          </div>
        </div>

        <main id="main" className="st-main gate-card stack">
          <StudioIcon name={pager ? 'bell' : 'user'} className="emblem" />
          <h1>
            {pager || register ? (
              t(titleKey, days)
            ) : (
              <>
                {t('studio.auth.hello')} <em>{t('site.name')}</em>
              </>
            )}
          </h1>
          <p>{t(subtitleKey, days)}</p>

          {(providers.length > 0 || outside) && (
            <>
              {outside && (
                <>
                  <a className="btn line google" href={outside}>
                    <GoogleMark />
                    {t('auth.google')}
                  </a>
                  <small>{t('auth.googleOutside')}</small>
                </>
              )}
              {providers.map((provider) => (
                <a
                  key={provider}
                  className={provider === 'google' ? 'btn line google' : 'btn line'}
                  href={`/api/auth/social/${provider}?lang=${locale}`}
                  onClick={() => rememberLanding(landing)}
                >
                  {provider === 'google' && <GoogleMark />}
                  {t(provider === 'google' ? 'auth.google' : 'auth.github')}
                </a>
              ))}
              <p className="gate-or">{t('studio.auth.or')}</p>
            </>
          )}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            {register && (
              <>
                <Field label={t('auth.name')} error={fields.name}>
                  {(p) => <Input {...p} value={form.name} onChange={set('name')} autoComplete="name" required />}
                </Field>
                <Field label={t('auth.businessName')} error={fields.businessName}>
                  {(p) => <Input {...p} value={form.businessName} onChange={set('businessName')} autoComplete="organization" required />}
                </Field>
              </>
            )}
            <Field label={t('auth.email')} error={fields.email}>
              {(p) => <Input {...p} type="email" dir="ltr" value={form.email} onChange={set('email')} autoComplete="email" required />}
            </Field>
            <Field label={t('auth.password')} hint={register ? t('auth.passwordHint') : undefined} error={fields.password}>
              {(p) => (
                <Input
                  {...p}
                  type="password"
                  dir="ltr"
                  value={form.password}
                  onChange={set('password')}
                  autoComplete={register ? 'new-password' : 'current-password'}
                  required
                />
              )}
            </Field>
            {error && error.code !== 'validation_failed' && (
              <p role="alert" className="rounded-xl border border-err/20 bg-err-bg px-4 py-3 text-sm text-err">
                {errorText(error)}
              </p>
            )}
            <Button type="submit" size="lg" loading={busy} className="mt-2 w-full">
              {t(register ? 'auth.createAccount' : 'auth.login')}
            </Button>
          </form>

          {REGISTRATION_IN_APP && (
            <Link to={(register ? '/login' : '/register') + query} className="btn line">
              {t(register ? 'auth.haveAccount' : 'auth.noAccount')} {t(register ? 'auth.login' : 'auth.startFree')}
            </Link>
          )}
          {/* Website only: the apps have no landing page to tour (see lib/platform.js). */}
          {PURCHASES_IN_APP && !pager && (
            <a className="txt" href="/#tour">
              <StudioIcon name="play" />
              {t('studio.auth.tour')}
            </a>
          )}
        </main>

        <div className="stack">
          {PURCHASES_IN_APP && (
            <nav aria-label={t('studio.auth.links')} className="between gate-links">
              <Link to="/">{t('studio.auth.home')}</Link>
              <Link to={pager ? '/pricing' : '/pricing/loyalty'}>{t('studio.nav.pricing')}</Link>
              <a href="https://mirqam.sa/support">{t('studio.auth.help')}</a>
            </nav>
          )}
          {/* Reachable before sign-in, in the app too (Google Play requires an in-app privacy policy link). */}
          <nav aria-label={t('settings.legal')} className="row gate-links minor-links">
            <Link to="/privacy">{t('legal.privacy')}</Link>
            <Link to="/terms">{t('legal.terms')}</Link>
            <Link to="/support">{t('legal.support')}</Link>
            <Link to="/delete-account">{t('legal.deleteAccount')}</Link>
          </nav>
        </div>
      </section>

      <section className="gate-art">
        {pager ? (
          <>
            <StudioIcon name="bell" className="gate-bell" />
            <h2>{t('auth.pager.panelTitle', days)}</h2>
            <p>{t('auth.pager.panel1', days)}</p>
          </>
        ) : (
          <>
            <h2>
              {t('studio.hero.line1')}
              <br />
              {t('studio.hero.line2')}
            </h2>
            <DevicePreview />
            <p>{t('studio.tour.caption')}</p>
          </>
        )}
      </section>
    </div>
  )
}
