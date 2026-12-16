import { ThemeToggle } from '@mirqam/ui'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/index.jsx'
import { PHONE_SHOWN, whatsapp } from '../lib/contact.js'
import { PURCHASES_IN_APP, REGISTRATION_IN_APP } from '../lib/platform.js'
import { useSession } from '../lib/session.jsx'
import { LocaleToggle } from './AppShell.jsx'
import PaymentMethods from './PaymentMethods.jsx'
import StudioBrand from './StudioBrand.jsx'
import StudioIcon from './StudioIcon.jsx'

/* On small screens the WhatsApp button (main.jsx) moves into the header whenever it would
   cover text or a control in its corner; studio.css reads html[data-wa-docked]. */
const KEEP_CLEAR = '[data-clear], .lead, .foot'

function useDockedWhatsApp(menuOpen) {
  useEffect(() => {
    const html = document.documentElement
    const small = window.matchMedia('(max-width:960px)')
    let frame = 0
    const place = () => {
      frame = 0
      const edge = window.innerHeight - 18
      const blocked =
        small.matches &&
        (menuOpen ||
          Boolean(document.activeElement?.closest('.lead')) ||
          [...document.querySelectorAll(KEEP_CLEAR)].some((zone) => {
            const r = zone.getBoundingClientRect()
            return r.left < 76 && r.bottom > edge - 61 && r.top < edge + 6
          }))
      html.toggleAttribute('data-wa-docked', blocked)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place)
    }
    const events = ['scroll', 'resize', 'focusin', 'focusout', 'click']
    for (const name of events) window.addEventListener(name, schedule, { passive: true })
    const watch = new ResizeObserver(schedule)
    watch.observe(document.body)
    place()
    return () => {
      for (const name of events) window.removeEventListener(name, schedule)
      watch.disconnect()
      cancelAnimationFrame(frame)
      html.removeAttribute('data-wa-docked')
    }
  }, [menuOpen])
}

function Prefs({ className = '' }) {
  const { t } = useI18n()
  return (
    <div className={`prefs ${className}`}>
      <LocaleToggle />
      <ThemeToggle labels={{ toDark: t('common.darkMode'), toLight: t('common.lightMode') }} />
    </div>
  )
}

function Header({ open, setOpen }) {
  const { t } = useI18n()
  const { status } = useSession()
  const burger = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      burger.current?.focus()
    }
    const onClick = (e) => {
      if (!burger.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [open, setOpen])
  const signedIn = status === 'auth'
  return (
    <header className="navhead">
      <div className="wrap between">
        <Link to="/" aria-label={t('site.name')}>
          <StudioBrand label={t('site.label')} alt={t('site.name')} />
        </Link>
        {/* Website only: the native app has no landing or pricing pages (see lib/platform.js). */}
        {PURCHASES_IN_APP && (
          <nav id="site-nav" aria-label={t('studio.nav.label')} className={open ? 'open' : ''}>
            <a href="/#tour">{t('studio.nav.tour')}</a>
            <Link to="/pricing/loyalty">{t('studio.nav.pricing')}</Link>
            <a href="/#faq">{t('studio.nav.faq')}</a>
            <a href="https://mirqam.sa">{t('studio.nav.platforms')}</a>
            <a href="/#contact" className="only-small">
              {t('studio.nav.contact')}
            </a>
            <Link to="/register" className="only-small">
              {t('auth.startFree')}
            </Link>
            <Prefs className="menu-prefs" />
          </nav>
        )}
        <div className="row">
          <Prefs />
          <Link className="signin inline" to={signedIn ? '/app' : '/login'}>
            <StudioIcon name={signedIn ? 'grid' : 'user'} />
            {t(signedIn ? 'landing.openConsole' : 'studio.nav.signin')}
          </Link>
          {/* The Android app offers sign-up but has no website menu. */}
          {!PURCHASES_IN_APP && REGISTRATION_IN_APP && !signedIn && (
            <Link to="/register" className="btn">
              {t('auth.startFree')}
            </Link>
          )}
          {PURCHASES_IN_APP && (
            <>
              <a className="btn action" href="/#contact">
                <span>{t('studio.nav.contact')}</span>
              </a>
              <button
                ref={burger}
                type="button"
                className="burger"
                aria-label={t('studio.nav.menu')}
                aria-expanded={open}
                aria-controls="site-nav"
                onClick={() => setOpen(!open)}
              >
                <StudioIcon name={open ? 'close' : 'menu'} />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const { t } = useI18n()
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Link to="/" aria-label={t('site.name')}>
              <StudioBrand label={t('site.label')} alt={t('site.name')} />
            </Link>
            <p>{t('studio.foot.company')}</p>
            <a href={whatsapp(t('studio.wa.more'))} target="_blank" rel="noopener noreferrer" dir="ltr">
              {PHONE_SHOWN}
            </a>
            <a href="mailto:contact@mirqam.sa">contact@mirqam.sa</a>
          </div>
          {PURCHASES_IN_APP && (
            <nav aria-labelledby="foot-product">
              <h3 id="foot-product">{t('site.name')}</h3>
              <a href="/#tour">{t('studio.foot.tour')}</a>
              <Link to="/pricing/loyalty">{t('studio.nav.pricing')}</Link>
              <Link to="/pricing">{t('landing.pricingTitle')}</Link>
              <Link to="/login">{t('studio.foot.portal')}</Link>
              <Link to="/register">{t('auth.startFree')}</Link>
            </nav>
          )}
          {REGISTRATION_IN_APP && (
            <nav aria-labelledby="foot-family">
              <h3 id="foot-family">{t('studio.foot.family')}</h3>
              <a href="https://mirqam.sa">{t('studio.foot.all')}</a>
              {PURCHASES_IN_APP && <a href="https://mirqam.sa/pricing">{t('studio.foot.priceGuide')}</a>}
              <a href="https://bot.mirqam.sa">{t('footer.bot')}</a>
              <a href="https://marketing.mirqam.sa">{t('footer.marketing')}</a>
              <a href="/blog/index.html">{t('footer.blog')}</a>
              <Link to="/support">{t('studio.foot.support')}</Link>
            </nav>
          )}
          {/* Website only: the native apps never sell anything (see lib/platform.js). */}
          {PURCHASES_IN_APP && <PaymentMethods />}
        </div>
        <div className="between copy">
          <span>{t('studio.foot.rights', { year: new Date().getFullYear() })}</span>
          <div className="row">
            <Link to="/privacy">{t('studio.foot.privacy')}</Link>
            <Link to="/terms">{t('studio.foot.terms')}</Link>
            <a href="https://mirqam.sa/legal/accessibility">{t('studio.foot.accessibility')}</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function PublicShell({ children }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  useDockedWhatsApp(open)
  return (
    <div className="st st-public flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-[100] rounded-xl bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        {t('common.skipToContent')}
      </a>
      <Header open={open} setOpen={setOpen} />
      <main id="main" className="st-main flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}
