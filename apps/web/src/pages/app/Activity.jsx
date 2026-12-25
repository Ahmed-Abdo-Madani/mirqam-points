import { Card, EmptyState, MqLedger, Select, Skeleton } from '@mirqam/ui'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/AppShell.jsx'
import EntriesTable from '../../components/EntriesTable.jsx'
import LoadError from '../../components/LoadError.jsx'
import Pagination from '../../components/Pagination.jsx'
import { useI18n } from '../../i18n/index.jsx'
import { useApi } from '../../lib/api.js'

const PAGE = 50
const KINDS = ['earn', 'redeem', 'adjust', 'void', 'expire']

export default function Activity() {
  const [query] = useSearchParams()
  const from = query.get('from') ?? ''
  const to = query.get('to') ?? ''
  return <ActivityList key={`${from}:${to}`} from={from} to={to} />
}

function ActivityList({ from, to }) {
  const { t } = useI18n()
  const [kind, setKind] = useState('')
  const [programId, setProgramId] = useState('')
  const [offset, setOffset] = useState(0)
  const programs = useApi('/programs')
  const params = new URLSearchParams({ limit: String(PAGE), offset: String(offset) })
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  if (kind) params.set('kind', kind)
  if (programId) params.set('programId', programId)
  const { data, loading, error, reload } = useApi(`/ledger/entries?${params}`)
  const filter = (setter) => (e) => {
    setter(e.target.value)
    setOffset(0)
  }

  return (
    <>
      <PageHeader title={t('nav.activity')} subtitle={t('activity.subtitle')} />
      <Card bodyClass="">
        <div className="flex flex-wrap gap-3 border-b border-line p-4">
          {(from || to) && (
            <div className="flex w-full flex-wrap items-center gap-3 text-sm">
              <bdi dir="ltr" className="tnum">
                {from} – {to}
              </bdi>
              <span className="text-muted">{t('dashboard.zone')}</span>
              <Link to="/app/activity" className="text-accent hover:underline">
                {t('dashboard.clearPeriod')}
              </Link>
            </div>
          )}
          <label className="w-full sm:w-52">
            <span className="sr-only">{t('activity.type')}</span>
            <Select value={kind} onChange={filter(setKind)}>
              <option value="">{t('activity.allTypes')}</option>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`kinds.${k}`)}
                </option>
              ))}
            </Select>
          </label>
          <label className="w-full sm:w-64">
            <span className="sr-only">{t('activity.program')}</span>
            <Select value={programId} onChange={filter(setProgramId)}>
              <option value="">{t('activity.allPrograms')}</option>
              {programs.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </label>
        </div>
        {loading && !data ? (
          <Skeleton className="px-6" rows={2} />
        ) : error && !data ? (
          <LoadError error={error} onRetry={reload} />
        ) : data?.items.length ? (
          <>
            <EntriesTable items={data.items} riyadh={Boolean(from)} />
            <Pagination total={data.total} limit={PAGE} offset={offset} onChange={setOffset} />
          </>
        ) : (
          <EmptyState
            icon={MqLedger}
            title={t(from ? 'dashboard.noActivity' : 'activity.emptyTitle')}
            desc={t(from ? 'dashboard.choosePeriod' : 'activity.emptyBody')}
          />
        )}
      </Card>
    </>
  )
}
