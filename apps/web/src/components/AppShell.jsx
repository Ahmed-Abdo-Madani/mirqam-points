import {
  Badge,
  Menu,
  MqBell,
  MqCoins,
  MqDashboard,
  MqGift,
  MqLanguage,
  MqLedger,
  MqLogOut,
  MqMegaphone,
  MqScan,
  MqSettings,
  MqUserPlus,
  MqUsers,
  ThemeToggle,
} from '@mirqam/ui'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n/index.jsx'
import { useApi } from '../lib/api.js'
import { takeLanding } from '../lib/auth-landing.js'
import { phoneTabs } from '../lib/pager-page.js'
import { PURCHASES_IN_APP } from '../lib/platform.js'
import { useSession } from '../lib/session.jsx'
import StudioBrand from './StudioBrand.jsx'
import StudioIcon from './StudioIcon.jsx'

/* Every page the role can open, in menu order. The side menu shows them all; Home on phones shows the admin ones as shortcuts. */
export function useNavItems() {
  const { t } = useI18n()
  const { can } = useSession()
  return [
    { to: '/app/billing', icon: MqCoins, label: t('billing.title'), show: can('owner') && PURCHASES_IN_APP },
    { to: '/app', end: true, icon: MqDashboard, label: t('nav.dashboard') },
    { to: '/app/cashier', icon: MqScan, label: t('nav.cashier'), show: can('transact') },
    // Mirqam Pager runs here (no Cashier app): its own tab, as the owner asked, for every role that runs tickets.
    { to: '/app/pager', icon: MqBell, label: t('nav.pager'), show: can('transact') },
    { to: '/app/members', icon: MqUsers, label: t('nav.members') },
    { to: '/app/programs', icon: MqCoins, label: t('nav.programs') },
    { to: '/app/campaigns', icon: MqMegaphone, label: t('nav.campaigns'), show: can('manage') },
    { to: '/app/gift-cards', icon: MqGift, label: t('nav.giftCards') },
    { to: '/app/activity', icon: MqLedger, label: t('nav.activity') },
    { to: '/app/staff', icon: MqUserPlus, label: t('nav.staff'), show: can('manage') },
    { to: '/app/settings', icon: MqSettings, label: t('nav.settings') },
  ].filter((item) => item.show !== false)
}

function SideNav() {
  const { t } = useI18n()
  const { me } = useSession()
  const nav = useNavItems()
  return (
    <>
      <StudioBrand inverse label={t('site.label')} alt={t('site.name')} />
      <div className="rail-head">
        <span className="avatar">
          <StudioIcon name="store" />
        </span>
        <span className="grow">
          {me?.tenant.name}
          <small>{t(`roles.${me?.role}`)}</small>
        </span>
      </div>
      <nav aria-label={t('nav.main')} className="rail-nav">
        {nav.map(({ to, end, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={end} className="rail-link">
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>
      {PURCHASES_IN_APP && (
        <div className="rail-end">
          <Link to="/" className="rail-link">
            <StudioIcon name="logout" />
            {t('studio.app.backToSite')}
          </Link>
        </div>
      )}
    </>
  )
}

/* Phones and the mobile app: three tabs with Scan in the middle, the layout counter staff already know
   from other loyalty apps. Admin pages are reached from Home; the desktop keeps the side menu. */
function BottomTabs() {
  const { t } = useI18n()
  const { can } = useSession()
  // Whether this workspace runs the pager (and has a loyalty programme): a cheap local read, no POS call.
  const { data: nav } = useApi('/pager/nav')
  const tabs = phoneTabs({ pagerLive: Boolean(nav?.pagerLive), hasProgram: nav ? nav.hasProgram : true, canTransact: can('transact') })
  const centre = tabs.includes('scan') ? 'scan' : tabs.includes('pager') && !tabs.includes('scan') ? 'pager' : null
  const side = tabs.includes('scan') && tabs.includes('pager')
  const tab = ({ isActive }) =>
    `flex min-h-14 flex-col items-center justify-end gap-1 text-[11.5px] font-semibold transition ${isActive ? 'text-accent' : 'text-muted hover:text-ink'}`
  return (
    <nav
      aria-label={t('tabs.label')}
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-3 pt-1.5 backdrop-blur lg:hidden"
      style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}
    >
      <div className={`mx-auto grid max-w-md items-end ${side ? 'grid-cols-4' : 'grid-cols-3'}`}>
        <NavLink to="/app" end className={tab}>
          <MqDashboard className="h-[22px] w-[22px]" />
          {t('tabs.home')}
        </NavLink>
        {centre ? (
          <NavLink to={centre === 'pager' ? '/app/pager' : '/app/cashier'} className={tab}>
            {({ isActive }) => (
              <>
                <span
                  className={`-mt-7 flex h-[60px] w-[60px] items-center justify-center rounded-full border-[5px] border-surface text-on-primary shadow-card ${isActive ? 'bg-accent' : 'bg-primary'}`}
                >
                  {centre === 'pager' ? <MqBell className="h-7 w-7" /> : <MqScan className="h-7 w-7" />}
                </span>
                {t(centre === 'pager' ? 'tabs.pager' : 'tabs.scan')}
              </>
            )}
          </NavLink>
        ) : (
          <span />
        )}
        {side && (
          <NavLink to="/app/pager" className={tab}>
            <MqBell className="h-[22px] w-[22px]" />
            {t('tabs.pager')}
          </NavLink>
        )}
        <NavLink to="/app/preferences" className={tab}>
          <MqSettings className="h-[22px] w-[22px]" />
          {t('tabs.settings')}
        </NavLink>
      </div>
    </nav>
  )
}

export function LocaleToggle({ className = '' }) {
  const { t, locale, setLocale } = useI18n()
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
      className={`inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-surface px-3 text-xs font-semibold text-muted transition hover:text-ink ${className}`}
      lang={locale === 'ar' ? 'en' : 'ar'}
    >
      <MqLanguage className="h-4 w-4" />
      {t('common.otherLanguage')}
    </button>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  const { t } = useI18n()
  const { me } = useSession()
  return (
    <div className="between page-title">
      <div>
        <p className="muted small">
          {me?.tenant.name} / {t('site.name')}
        </p>
        <h1>{title}</h1>
        {subtitle && <p className="deck">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/* Renewal notice for every role: the subscription is ending, has ended, or (when the paywall is on) is missing. */
function SubscriptionBanner() {
  const { t } = useI18n()
  const { can } = useSession()
  const { data } = useApi('/billing/state')
  if (!data) return null
  const { state, daysLeft, enforced } = data
  const show = state === 'expiring' || state === 'expired' || (enforced && (state === 'none' || state === 'trial'))
  if (!show) return null
  const bad = state === 'expired' || state === 'none'
  // The iOS app shows status only (no renewal call to action); see lib/platform.js.
  const copyKey = PURCHASES_IN_APP ? `billing.banner.${state}` : `billing.status.${state}`
  return (
    <div
      role={bad ? 'alert' : 'status'}
      className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${bad ? 'border-err/20 bg-err-bg text-err' : 'border-warn/20 bg-warn-bg text-warn'}`}
    >
      <span className="font-semibold">{t(copyKey, { n: daysLeft })}</span>
      {!PURCHASES_IN_APP ? null : can('owner') ? (
        <NavLink to="/app/billing" className="font-bold underline">
          {t('billing.banner.cta')}
        </NavLink>
      ) : (
        <span>{t('billing.banner.ownerOnly')}</span>
      )}
    </div>
  )
}

export default function AppShell() {
  const { t } = useI18n()
  const { me, logout } = useSession()
  const navigate = useNavigate()
  // Back from a social sign-in that started on a pager sign-up: go where the visitor was headed, once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once on mount.
  useEffect(() => {
    const to = takeLanding()
    if (to) navigate(to, { replace: true })
  }, [])

  return (
    <div className="st-app">
      <a href="#main" className="sr-only z-[100] rounded-xl bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        {t('common.skipToContent')}
      </a>

      <aside className="rail no-print max-lg:hidden">
        <SideNav />
      </aside>

      <div className="desk">
        <header className="bar between no-print">
          <div className="row grow">
            <span className="bar-name">{t('site.name')}</span>
            <span className="bar-note">{me?.tenant.name}</span>
          </div>
          <div className="prefs">
            <LocaleToggle className="max-sm:hidden" />
            <ThemeToggle labels={{ toDark: t('common.darkMode'), toLight: t('common.lightMode') }} />
          </div>
          <Menu
            button={({ toggle, open }) => (
              <button
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-haspopup="menu"
                aria-label={me?.user.name}
                className="account"
              >
                <span className="avatar">{me?.user.name?.[0]}</span>
                <span className="hidden max-w-32 truncate sm:inline">{me?.user.name}</span>
              </button>
            )}
            header={
              <>
                <p className="text-sm font-bold">{me?.user.name}</p>
                <p className="text-xs text-muted" dir="ltr">
                  {me?.user.email}
                </p>
              </>
            }
            items={[
              {
                label: t('auth.logout'),
                icon: <MqLogOut className="h-4 w-4" />,
                danger: true,
                onClick: async () => {
                  await logout()
                  navigate('/login')
                },
              },
            ]}
          />
        </header>

        <main id="main" className="st-main">
          <SubscriptionBanner />
          <Outlet />
        </main>
      </div>
      <BottomTabs />
    </div>
  )
}

export function RoleBadge({ role }) {
  const { t } = useI18n()
  const tone = { owner: 'teal', manager: 'blue', cashier: 'gray', analyst: 'amber' }[role]
  return <Badge tone={tone}>{t(`roles.${role}`)}</Badge>
}
