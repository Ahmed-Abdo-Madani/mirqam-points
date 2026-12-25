import { Card, EmptyState, Input, MqCheckCircle, MqCoins, MqLedger, MqReward, MqScan, MqTrendUp, MqUsers, Skeleton } from '@mirqam/ui'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useNavItems } from '../../components/AppShell.jsx'
import EntriesTable from '../../components/EntriesTable.jsx'
import LoadError from '../../components/LoadError.jsx'
import StudioIcon from '../../components/StudioIcon.jsx'
import { useI18n } from '../../i18n/index.jsx'
import { useApi } from '../../lib/api.js'
import { num } from '../../lib/format.js'
import { riyadhDay } from '../../lib/pager-page.js'
import { cacheScopeOf, useSession } from '../../lib/session.jsx'

function Onboarding({ programs, summary }) {
  const { t } = useI18n()
  const steps = [
    { done: programs.length > 0, label: t('dashboard.stepCreate'), to: '/app/programs' },
    { done: programs.some((p) => p.status === 'active'), label: t('dashboard.stepActivate'), to: '/app/programs' },
    { done: summary.hasMembers, label: t('dashboard.stepMember'), to: '/app/members' },
    { done: summary.hasEarned, label: t('dashboard.stepEarn'), to: '/app/cashier' },
  ]
  if (steps.every((s) => s.done)) return null
  return (
    <Card title={t('dashboard.onboardingTitle')} subtitle={t('dashboard.onboardingSubtitle')} className="mb-6">
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link
              to={s.to}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${s.done ? 'border-ok/20 bg-ok-bg text-ok' : 'border-line hover:border-brand-500'}`}
            >
              {s.done ? (
                <MqCheckCircle className="h-5 w-5 shrink-0" />
              ) : (
                <span className="tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tint text-xs text-accent">{i + 1}</span>
              )}
              {s.label}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  )
}

/* Phones and the mobile app have no side menu: the pages beyond Scan and Settings open from here. */
function Shortcuts() {
  const { t } = useI18n()
  const items = useNavItems().filter((i) => !['/app', '/app/cashier', '/app/settings'].includes(i.to))
  return (
    <nav aria-label={t('dashboard.shortcuts')} className="mb-6 lg:hidden">
      <h2 className="mb-3 text-base font-bold">{t('dashboard.shortcuts')}</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {items.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-[72px] flex-col justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold transition hover:border-brand-500"
          >
            <Icon className="h-5 w-5 text-accent" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}

/* The side menu's daily pages, next to the recent transactions on wide screens. */
function DailyWork() {
  const { t } = useI18n()
  const items = useNavItems().filter((i) => ['/app/cashier', '/app/members', '/app/programs', '/app/gift-cards', '/app/activity'].includes(i.to))
  return (
    <nav aria-labelledby="daily-title" className="panel handles max-lg:hidden">
      <h2 id="daily-title">{t('studio.app.daily')}</h2>
      {items.map(({ to, icon: Icon, label }) => (
        <Link key={to} to={to} className="handle">
          <Icon />
          <span className="grow">{label}</span>
          <StudioIcon name="forward" className="flip" />
        </Link>
      ))}
    </nav>
  )
}

function Statistic({ label, value, hint, icon: Icon }) {
  return (
    <div className="panel statistic">
      <span className="stat-icon">
        <Icon />
      </span>
      <div className="grow">
        <span className="muted">{label}</span>
        <b>{value}</b>
        <p>{hint}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { t } = useI18n()
  const { me, can } = useSession()
  const storageKey = `mp:period:${cacheScopeOf(me)}`
  const programs = useApi('/programs')

  return (
    <>
      <div className="between page-title">
        <div>
          <p className="muted small">
            {me.tenant.name} / {t('site.name')}
          </p>
          <h1>{t('dashboard.welcome', { name: me.user.name.split(' ')[0] })}</h1>
        </div>
        {can('transact') && (
          <Link to="/app/cashier" className="btn">
            <MqScan className="h-5 w-5" />
            {t('dashboard.openCashier')}
          </Link>
        )}
      </div>

      <Shortcuts />

      <DashboardPeriod key={storageKey} storageKey={storageKey} programs={programs} />
    </>
  )
}

const periods = ['today', 'yesterday', 'week', 'month', 'lastMonth', 'year', 'all', 'custom']

// Treat the Riyadh date as a calendar label. UTC arithmetic keeps the browser's
// local time zone (and DST) out of weekday, month and year boundaries.
function rangeFor(period, today) {
  const d = new Date(today)
  const day = (offset) => new Date(d.getTime() + offset * 86400000).toISOString().slice(0, 10)
  switch (period.kind) {
    case 'yesterday':
      return { from: day(-1), to: day(-1) }
    case 'week':
      return { from: day(-d.getUTCDay()), to: today }
    case 'month':
      return { from: day(1 - d.getUTCDate()), to: today }
    case 'lastMonth': {
      const to = day(-d.getUTCDate())
      return { from: `${to.slice(0, 7)}-01`, to }
    }
    case 'year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today }
    case 'all':
      return null
    case 'custom':
      return { from: period.from, to: period.to }
    default:
      return { from: today, to: today }
  }
}

function validDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= '0001-01-01' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  )
}

function validPeriod(period) {
  if (period.kind !== 'custom') return periods.includes(period.kind)
  return validDate(period.from) && validDate(period.to) && period.from <= period.to
}

function readPeriod(key) {
  try {
    const value = JSON.parse(sessionStorage.getItem(key))
    if (value && validPeriod(value)) return value
  } catch {
    /* Storage is optional. */
  }
  return { kind: 'today' }
}

function useRiyadhToday() {
  const [today, setToday] = useState(() => riyadhDay())
  useEffect(() => {
    let timer
    function update() {
      clearTimeout(timer)
      const date = riyadhDay()
      setToday(date)
      const tomorrow = Date.parse(`${date}T00:00:00+03:00`) + 86400000
      timer = setTimeout(update, Math.max(1000, tomorrow - Date.now() + 100))
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return today
}

function DashboardPeriod({ storageKey, programs }) {
  const { t } = useI18n()
  const today = useRiyadhToday()
  const [period, setPeriod] = useState(() => readPeriod(storageKey))
  const valid = validPeriod(period)
  const range = rangeFor(period, today)
  const query = valid && range ? new URLSearchParams(range).toString() : ''

  function select(next) {
    setPeriod(next)
    if (!validPeriod(next)) return
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* Filtering still works when storage is disabled. */
    }
  }

  return (
    <>
      <fieldset className="mb-5 min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <legend className="sr-only">{t('dashboard.period')}</legend>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-tint p-1 sm:grid-cols-4 xl:flex xl:flex-wrap">
          {periods.map((kind) => (
            <button
              type="button"
              key={kind}
              aria-pressed={period.kind === kind}
              className={`min-h-11 grow rounded-lg px-2 py-2 text-sm font-semibold transition focus-visible:outline-accent ${period.kind === kind ? 'bg-surface text-accent shadow-sm' : 'text-muted hover:text-accent'}`}
              onClick={() => {
                if (period.kind === kind) return
                select(kind === 'custom' ? { kind, from: range?.from ?? today, to: range?.to ?? today } : { kind })
              }}
            >
              {t(`dashboard.${kind}`)}
            </button>
          ))}
        </div>
        {period.kind === 'custom' && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {['from', 'to'].map((field) => (
              <label key={field} className="min-w-0 text-sm font-semibold">
                {t(`dashboard.${field}`)}
                <Input
                  type="date"
                  className="tnum mt-1 w-full min-w-0"
                  dir="ltr"
                  required
                  value={period[field]}
                  aria-invalid={!valid}
                  onChange={(event) => select({ ...period, [field]: event.target.value })}
                />
              </label>
            ))}
          </div>
        )}
        {valid ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {range && (
              <bdi className="tnum font-semibold text-ink" dir="ltr">
                {range.from === range.to ? range.from : `${range.from} – ${range.to}`}
              </bdi>
            )}
            <span>{t('dashboard.riyadh')}</span>
          </p>
        ) : (
          <p role="alert" className="mt-3 text-sm text-err">
            {t('dashboard.invalidRange')}
          </p>
        )}
      </fieldset>
      {valid && <Reports key={query} query={query} programs={programs} />}
    </>
  )
}

function Reports({ query, programs }) {
  const { t } = useI18n()
  const summary = useApi(query ? `/ledger/summary?${query}` : '/ledger/summary', { fresh: true })
  const recent = useApi(query ? `/ledger/entries?limit=8&${query}` : '/ledger/entries?limit=8', { fresh: true })
  const activity = query ? `/app/activity?${query}` : '/app/activity'
  return (
    <>
      {summary.data && programs.data && <Onboarding programs={programs.data.items} summary={summary.data} />}

      <div className="numbers">
        {summary.loading && !summary.data ? (
          <Skeleton rows={1} className="col-span-full" />
        ) : summary.error && !summary.data ? (
          <div className="mq-card col-span-full">
            <LoadError error={summary.error} onRetry={summary.reload} />
          </div>
        ) : (
          summary.data && (
            <>
              <Statistic
                label={t('dashboard.members')}
                value={num(summary.data.members)}
                hint={t('dashboard.joined', { n: num(summary.data.joined) })}
                icon={MqUsers}
              />
              {/* Points lead; stamps are a different unit and are shown beside, never added. */}
              {[
                ['outstanding', MqCoins],
                ['earned', MqTrendUp],
                ['redeemed', MqReward],
              ].map(([metric, icon]) => (
                <Statistic
                  key={metric}
                  label={t(`dashboard.${metric}`)}
                  value={num(summary.data.points[metric])}
                  hint={t('dashboard.pointsAndStamps', { n: num(summary.data.stamps[metric]) })}
                  icon={icon}
                />
              ))}
            </>
          )
        )}
      </div>

      <div className="analytics">
        <Card
          title={t('dashboard.recent')}
          action={
            <Link to={activity} className="text-sm font-semibold text-accent hover:underline">
              {t('common.viewAll')}
            </Link>
          }
          bodyClass=""
        >
          {recent.loading && !recent.data ? (
            <Skeleton className="px-6" />
          ) : recent.error && !recent.data ? (
            <LoadError error={recent.error} onRetry={recent.reload} />
          ) : recent.data?.items.length ? (
            <EntriesTable items={recent.data.items} compact riyadh />
          ) : (
            <EmptyState icon={MqLedger} title={t('dashboard.noActivity')} desc={t('dashboard.choosePeriod')} />
          )}
        </Card>
        <DailyWork />
      </div>

      {summary.data && (
        <section className="panel due between">
          <div>
            <h2>{t('dashboard.joined', { n: num(summary.data.joined) })}</h2>
            <p>{t('studio.app.newMembersBody', { n: num(summary.data.entries) })}</p>
          </div>
          <Link to={activity} className="btn light">
            <StudioIcon name="chart" />
            {t('studio.app.report')}
          </Link>
        </section>
      )}
    </>
  )
}
