/* A tablet showing the dashboard with sample data (landing, loyalty pricing, sign-in).
   It is a picture: inert, hidden from assistive technology, no links and no requests. The
   caption under it must always say the data is a sample. */
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/index.jsx'
import StudioBrand from './StudioBrand.jsx'
import StudioIcon from './StudioIcon.jsx'

const WIDTH = 1250
const DOTS = [93, 131, 112, 155, 149, 197, 188]
const TOTAL = DOTS.reduce((a, b) => a + b, 0)
const MEMBERS = [
  { id: 'a', stamps: 6 },
  { id: 'b', stamps: 8 },
  { id: 'c', stamps: 4 },
  { id: 'd', stamps: 2 },
]
const GOAL = 8
const TABS = [
  ['overview', 'grid'],
  ['card', 'brush'],
  ['members', 'users'],
  ['rewards', 'gift'],
  ['ledger', 'receipt'],
  ['report', 'chart'],
  ['settings', 'settings'],
]

function Graph() {
  const { t, locale } = useI18n()
  const max = Math.max(...DOTS) * 1.16
  const x = (i) => (locale === 'ar' ? 612 - i * 98 : 24 + i * 98)
  const points = DOTS.map((n, i) => [x(i), 200 - (180 * n) / max])
  const bend = locale === 'ar' ? 48 : -48
  const line = points.map(([px, py], i) => (i ? `C ${px + bend} ${points[i - 1][1]} ${px + bend} ${py} ${px} ${py}` : `M ${px} ${py}`)).join(' ')
  return (
    <div className="graph">
      <svg viewBox="0 0 636 218" aria-hidden="true">
        <defs>
          <linearGradient id="st-graph-fill" x2="0" y2="1">
            <stop stopColor="#11b6a7" stopOpacity="0.48" />
            <stop offset="1" stopColor="#11b6a7" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[36, 77, 118, 159, 200].map((y) => (
          <path key={y} d={`M18 ${y}H618`} className="graph-grid" />
        ))}
        <path d={`${line} V200 H${x(0)} Z`} className="graph-area" />
        <path d={line} className="graph-line" />
        {points.map(([px, py]) => (
          <circle key={px} cx={px} cy={py} r="5" className="graph-dot" />
        ))}
      </svg>
      <div className="between graph-labels">
        {DOTS.map((_, i) => (
          <span key={i}>{t(`studio.demo.days.d${i}`)}</span>
        ))}
      </div>
    </div>
  )
}

function Overview() {
  const { t } = useI18n()
  return (
    <>
      <div className="numbers">
        {[
          ['brush', 'rewardStamps', GOAL],
          ['users', 'members', MEMBERS.length],
          ['receipt', 'moves', 3],
        ].map(([icon, key, value]) => (
          <div key={key} className="panel statistic">
            <span className="stat-icon">
              <StudioIcon name={icon} />
            </span>
            <div>
              <span className="muted">{t(`studio.demo.${key}`)}</span>
              <p>
                <b>{value}</b>
              </p>
            </div>
          </div>
        ))}
      </div>
      <div className="analytics">
        <div className="panel trend">
          <div className="between">
            <strong className="panel-title">{t('studio.demo.added')}</strong>
            <span className="switch">
              <span className="on">{t('studio.demo.thisWeek')}</span>
              <span>{t('studio.demo.before')}</span>
            </span>
          </div>
          <div className="between totals">
            <span>
              <b className="money">{TOTAL.toLocaleString('en-US')}</b> {t('studio.demo.stamp')}
            </span>
            <output>
              {t('studio.demo.best')} · {Math.max(...DOTS)} {t('studio.demo.stamp')}
            </output>
          </div>
          <Graph />
        </div>
        <div className="panel handles">
          <strong className="panel-title">{t('studio.demo.daily')}</strong>
          {TABS.slice(1, 5).map(([key, icon]) => (
            <span key={key} className="handle">
              <StudioIcon name={icon} />
              <span className="grow">{t(`studio.demo.${key}`)}</span>
              <StudioIcon name="forward" className="flip" />
            </span>
          ))}
        </div>
      </div>
      <div className="panel due between">
        <div>
          <strong className="panel-title">{t('studio.demo.top')}</strong>
          <p>{t('studio.demo.topBody')}</p>
        </div>
        <span className="btn light">
          <StudioIcon name="chart" /> {t('studio.demo.details')}
        </span>
      </div>
    </>
  )
}

function Kinds() {
  const { t } = useI18n()
  return (
    <span className="row">
      <span className="btn mini">
        <StudioIcon name="coffee" />
        {t('studio.demo.stamps')}
      </span>
      <span className="btn line mini">
        <StudioIcon name="star" />
        {t('studio.demo.points')}
      </span>
    </span>
  )
}

function CardStudio() {
  const { t } = useI18n()
  const member = MEMBERS[0]
  const field = (label, value, select) => (
    <div className="field">
      <span>{t(`studio.demo.${label}`)}</span>
      <span className={`control ${select ? 'control-select' : ''}`}>{value}</span>
    </div>
  )
  return (
    <div className="lty-main">
      <div className="panel lty-options">
        <div className="between">
          <strong className="panel-title">{t('studio.demo.design')}</strong>
          <Kinds />
        </div>
        <p className="muted">{t('studio.demo.designNote')}</p>
        {field('shop', t('studio.demo.shopName'))}
        <div>
          <p>{t('studio.demo.colour')}</p>
          <div className="row swatches">
            {['palm', 'night', 'berry', 'coffee'].map((c, i) => (
              <span key={c} className={`swatch swatch-${c} ${i === 0 ? 'on' : ''}`}>
                <i />
              </span>
            ))}
          </div>
        </div>
        {field('reward', t('studio.demo.rewardName'))}
        {field('goal', GOAL, true)}
        <p className="small muted">{t('studio.demo.keep')}</p>
        <span className="btn">
          <StudioIcon name="users" />
          {t('studio.demo.manage')}
        </span>
      </div>
      <div className="lty-preview">
        <span className="control control-select lty-pick">{t('studio.demo.names.a')} · 0001</span>
        <div className="lty-card">
          <div className="between">
            <div className="grow">
              <p className="small">{t('studio.demo.stampCard')}</p>
              <strong className="panel-title">{t('studio.demo.shopName')}</strong>
            </div>
            <span className="lty-cup">
              <StudioIcon name="coffee" />
            </span>
          </div>
          <div className="lty-stamps">
            {Array.from({ length: GOAL }, (_, i) => (
              <span key={i} className={i < member.stamps ? 'lty-filled' : ''}>
                {i < member.stamps ? <StudioIcon name="coffee" /> : i + 1}
              </span>
            ))}
          </div>
          <div>
            <div className="between">
              <span>{t('studio.demo.next')}</span>
              <b dir="ltr">
                {member.stamps} / {GOAL}
              </b>
            </div>
            <strong className="lty-prize">{t('studio.demo.rewardName')}</strong>
          </div>
          <div className="between lty-foot">
            <b>{t('studio.demo.names.a')}</b>
            <span className="small">{t('studio.demo.number')} · 0001</span>
          </div>
        </div>
        <span className="btn light mini">
          <StudioIcon name="plus" />
          {t('studio.demo.addStamp')}
        </span>
      </div>
    </div>
  )
}

function MemberTile({ member, index }) {
  const { t } = useI18n()
  const due = member.stamps >= GOAL
  return (
    <div className="item lty-tile">
      <div className="between">
        <strong className="tile-title">{t(`studio.demo.names.${member.id}`)}</strong>
        <span className={`badge ${due ? '' : 'dim'}`}>{due ? t('studio.demo.due') : `${t('studio.demo.member')} 000${index + 1}`}</span>
      </div>
      <div>
        <div className="between">
          <b>
            {member.stamps} {t('studio.demo.stamp')}
          </b>
          <span className="muted small">{due ? t('studio.demo.ready') : t('studio.demo.left', { n: GOAL - member.stamps })}</span>
        </div>
        <span className="meter">
          <i style={{ inlineSize: `${(member.stamps / GOAL) * 100}%` }} />
        </span>
      </div>
      <div className="row">
        <span className="btn light mini">
          <StudioIcon name="plus" />
          {t('studio.demo.addStamp')}
        </span>
        {due && (
          <span className="btn mini">
            <StudioIcon name="gift" />
            {t('studio.demo.give')}
          </span>
        )}
        <span className="btn line mini">
          <StudioIcon name="card" />
          {t('studio.demo.view')}
        </span>
      </div>
    </div>
  )
}

function Members() {
  const { t } = useI18n()
  return (
    <div className="panel stack">
      <div className="between">
        <Kinds />
        <span className="btn">
          <StudioIcon name="plus" />
          {t('studio.demo.newMember')}
        </span>
      </div>
      <span className="control muted">{t('studio.demo.search')}</span>
      <div className="lty-tiles">
        {MEMBERS.map((m, i) => (
          <MemberTile key={m.id} member={m} index={i} />
        ))}
      </div>
    </div>
  )
}

function RewardsScene() {
  const { t } = useI18n()
  return (
    <div className="panel stack">
      <div className="between">
        <strong className="panel-title">{t('studio.demo.rewardName')}</strong>
        <Kinds />
      </div>
      <div className="lty-tiles">
        {[
          ['cost', `${GOAL} ${t('studio.demo.stamp')}`],
          ['eligible', 1],
          ['given', 1],
        ].map(([key, value]) => (
          <div key={key} className="item">
            <p className="muted">{t(`studio.demo.${key}`)}</p>
            <strong className="money">{value}</strong>
          </div>
        ))}
      </div>
      <strong className="tile-title">{t('studio.demo.readyTitle')}</strong>
      <div className="lty-tiles">
        <MemberTile member={MEMBERS[1]} index={1} />
      </div>
      <div className="row">
        <span className="btn line mini">
          <StudioIcon name="users" />
          {t('studio.demo.allMembers')}
        </span>
        <span className="btn line mini">
          <StudioIcon name="receipt" />
          {t('studio.demo.ledger')}
        </span>
      </div>
    </div>
  )
}

const SCENES = { overview: Overview, card: CardStudio, members: Members, rewards: RewardsScene }

/** @param {{scene?: 'overview'|'card'|'members'|'rewards'}} props */
export default function DevicePreview({ scene = 'overview' }) {
  const { t } = useI18n()
  const screen = useRef(null)
  const [scale, setScale] = useState(0)
  useEffect(() => {
    const el = screen.current
    const fit = () => setScale(el.clientWidth / WIDTH)
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const Scene = SCENES[scene]
  return (
    <div className="device" aria-hidden="true" inert="">
      <div className="screen" ref={screen}>
        <div className="demo" style={{ transform: `scale(${scale})` }}>
          <div className="rail">
            <StudioBrand inverse label={t('site.label')} alt="" />
            <div className="rail-head">
              <span className="avatar">
                <StudioIcon name="gift" />
              </span>
              <span>{t('studio.demo.org')}</span>
            </div>
            <div className="rail-nav">
              {TABS.map(([key, icon]) => (
                <span key={key} className={`rail-link ${key === scene ? 'on' : ''} ${key === 'report' ? 'rail-gap' : ''}`}>
                  <StudioIcon name={icon} />
                  {t(`studio.demo.${key}`)}
                </span>
              ))}
            </div>
            <div className="rail-end">
              <span className="rail-link">
                <StudioIcon name="tag" />
                {t('studio.demo.quote')}
              </span>
              <span className="rail-link">
                <StudioIcon name="logout" />
                {t('studio.demo.back')}
              </span>
            </div>
          </div>
          <div className="demo-desk">
            <div className="bar between">
              <div className="row">
                <span className="bar-name">{t('site.name')}</span>
                <span className="bar-note">{t('studio.demo.notice')}</span>
              </div>
              <span className="avatar">{t('site.name')[0]}</span>
            </div>
            <div className="demo-main">
              <div className="between page-title">
                <div>
                  <p className="muted small">
                    {t('studio.demo.org')} / {t('site.name')}
                  </p>
                  <strong className="demo-title">{t(`studio.demo.${scene}`)}</strong>
                </div>
                {scene === 'overview' && (
                  <span className="btn">
                    <StudioIcon name="brush" />
                    {t('studio.demo.card')}
                  </span>
                )}
              </div>
              <div className="workspace">
                <Scene />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
