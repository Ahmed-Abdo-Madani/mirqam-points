import { Card, EmptyState, MqCheckCircle, MqCoins, MqLedger, MqReward, MqScan, MqTrendUp, MqUsers, Skeleton } from '@mirqam/ui'
import { Link } from 'react-router-dom'
import { useNavItems } from '../../components/AppShell.jsx'
import EntriesTable from '../../components/EntriesTable.jsx'
import LoadError from '../../components/LoadError.jsx'
import StudioIcon from '../../components/StudioIcon.jsx'
import { useI18n } from '../../i18n/index.jsx'
import { useApi } from '../../lib/api.js'
import { num } from '../../lib/format.js'
import { useSession } from '../../lib/session.jsx'

function Onboarding({ programs, summary }) {
  const { t } = useI18n()
  const steps = [
    { done: programs.length > 0, label: t('dashboard.stepCreate'), to: '/app/programs' },
    { done: programs.some((p) => p.status === 'active'), label: t('dashboard.stepActivate'), to: '/app/programs' },
    { done: summary.members > 0, label: t('dashboard.stepMember'), to: '/app/members' },
    { done: summary.points.earned + summary.stamps.earned > 0, label: t('dashboard.stepEarn'), to: '/app/cashier' },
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
  const summary = useApi('/ledger/summary')
  const programs = useApi('/programs')
  const recent = useApi('/ledger/entries?limit=8')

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
                hint={t('dashboard.new30d', { n: num(summary.data.members30d) })}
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
            <Link to="/app/activity" className="text-sm font-semibold text-accent hover:underline">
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
            <EntriesTable items={recent.data.items} compact />
          ) : (
            <EmptyState icon={MqLedger} title={t('activity.emptyTitle')} desc={t('activity.emptyBody')} />
          )}
        </Card>
        <DailyWork />
      </div>

      {summary.data && (
        <section className="panel due between">
          <div>
            <h2>{t('studio.app.newMembers', { n: num(summary.data.members30d) })}</h2>
            <p>{t('studio.app.newMembersBody', { n: num(summary.data.entries30d) })}</p>
          </div>
          <Link to="/app/activity" className="btn light">
            <StudioIcon name="chart" />
            {t('studio.app.report')}
          </Link>
        </section>
      )}
    </>
  )
}
