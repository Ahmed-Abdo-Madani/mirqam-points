import { MqCheck, MqCoins, MqGift, MqPass, MqScan, MqShieldCheck } from '@mirqam/ui'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DevicePreview from '../components/DevicePreview.jsx'
import LeadForm from '../components/LeadForm.jsx'
import { CycleSwitch, PagerFinePrint, PagerPlanCards } from '../components/PagerPlans.jsx'
import PassPreview from '../components/PassPreview.jsx'
import PublicShell from '../components/PublicShell.jsx'
import StudioIcon from '../components/StudioIcon.jsx'
import { useI18n } from '../i18n/index.jsx'
import { whatsapp } from '../lib/contact.js'

const FEATURES = [
  { icon: MqPass, key: 'passes' },
  { icon: MqCoins, key: 'programs' },
  { icon: MqScan, key: 'cashier' },
  { icon: MqGift, key: 'giftCards' },
  { icon: MqShieldCheck, key: 'trust' },
]
const TOUR = [
  ['cards', 'card'],
  ['members', 'members'],
  ['rewards', 'rewards'],
]
const QUESTIONS = ['where', 'type', 'cost']

function Hero() {
  const { t } = useI18n()
  return (
    <section className="hero">
      <img src="/brand/studio-loyalty.svg" width="1200" height="850" fetchpriority="high" alt="" />
      <div className="wrap">
        <div className="copyblock">
          <div className="eyebrow" data-clear>
            <StudioIcon name="gift" />
            {t('site.name')}
          </div>
          <h1 data-clear>
            {t('studio.hero.line1')}
            <br />
            <em>{t('studio.hero.line2')}</em>
          </h1>
          <p data-clear>{t('studio.hero.body')}</p>
          <div className="row" data-clear>
            <Link className="btn mint action" to="/register">
              <StudioIcon name="grid" />
              <span>{t('studio.hero.try')}</span>
            </Link>
            <a className="btn glass" href="#tour">
              <StudioIcon name="play" />
              <span>{t('studio.hero.tour')}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function Tour() {
  const { t } = useI18n()
  const [step, setStep] = useState(0)
  const [key, scene] = TOUR[step]
  return (
    <section className="tour wrap" id="tour">
      <div className="tourtext" data-clear>
        <span className="eyebrow">
          <StudioIcon name="device" />
          {t('studio.nav.tour')}
        </span>
        <div className="row toggle">
          {TOUR.map(([id], i) => (
            <button key={id} type="button" aria-pressed={i === step} onClick={() => setStep(i)}>
              {t(`studio.tour.scenes.${id}.tab`)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2>{t(`studio.tour.scenes.${key}.title`)}</h2>
          <p>{t(`studio.tour.scenes.${key}.body`)}</p>
        </div>
        <Link className="txt" to="/register">
          {t('studio.tour.open')} <StudioIcon name="grid" />
        </Link>
      </div>
      <div className="frame" data-clear>
        <DevicePreview scene={scene} />
        <p>{t('studio.tour.caption')}</p>
      </div>
    </section>
  )
}

/* Below: what the live page says beyond the design, in the same language. */
function Features() {
  const { t } = useI18n()
  return (
    <section className="feats wrap" aria-labelledby="features-title">
      <div className="center">
        <span className="eyebrow">
          <StudioIcon name="card" />
          {t('landing.featuresKicker')}
        </span>
        <h2 id="features-title">{t('landing.featuresTitle')}</h2>
      </div>
      <div className="featgrid">
        {FEATURES.map(({ icon: Icon, key }) => (
          <article key={key} className="panel" data-clear>
            <span className="stat-icon">
              <Icon />
            </span>
            <h3>{t(`landing.features.${key}.title`)}</h3>
            <p>{t(`landing.features.${key}.body`)}</p>
          </article>
        ))}
        <section className="passcell" aria-label={t('landing.previewTitle')}>
          <PassPreview
            merchant={t('landing.demoMerchant')}
            programName={t('landing.demoProgram')}
            type="stamps"
            balance={7}
            stampsRequired={10}
            memberName={t('landing.demoMember')}
            labels={{ balance: t('pass.stamps'), member: t('pass.member') }}
            design={{ background: '#123c36', foreground: '#ffffff', label: '#8be6de' }}
          />
          <div className="panel passnote">
            <span className="stat-icon">
              <MqCoins />
            </span>
            <span>
              {t('landing.toastTitle')}
              <small>{t('landing.toastBody')}</small>
            </span>
          </div>
        </section>
      </div>
    </section>
  )
}

function PagerEntry() {
  const { t, locale } = useI18n()
  return (
    <section id="pager" className="wrap pagerline" aria-labelledby="pager-title">
      <div className="panel between">
        <span className="stat-icon">
          <StudioIcon name="bell" />
        </span>
        <div className="grow">
          <h2 id="pager-title">{t('pager.title')}</h2>
          <p>{t('pager.subtitle')}</p>
        </div>
        <Link to="/pricing" className="btn line">
          <StudioIcon name="tag" />
          {locale === 'ar' ? 'باقات البيجر وأسعاره' : 'Pager plans and prices'}
        </Link>
      </div>
    </section>
  )
}

function Faq() {
  const { t } = useI18n()
  return (
    <section className="faq wrap" id="faq" data-clear>
      <div>
        <h2>
          {t('studio.faq.title')} <em>{t('studio.faq.accent')}</em>
        </h2>
        <a className="txt" href={whatsapp(t('studio.wa.ask'))} target="_blank" rel="noopener noreferrer">
          <StudioIcon name="whatsapp" />
          {t('studio.faq.ask')}
        </a>
      </div>
      <div>
        {QUESTIONS.map((key) => (
          <details key={key}>
            <summary>
              {t(`studio.faq.items.${key}.q`)}
              <StudioIcon name="plus" />
            </summary>
            <p>{t(`studio.faq.items.${key}.a`)}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

function StartNow() {
  const { t, locale } = useI18n()
  return (
    <section className="startnow wrap" aria-labelledby="start-title">
      <div data-clear>
        <h2 id="start-title">{t('landing.ctaTitle')}</h2>
        <p className="deck">{t('landing.ctaBody')}</p>
        <div className="row">
          <Link to="/register" className="btn">
            {t('auth.startFree')}
          </Link>
          <Link to="/login" className="btn line">
            {t('auth.login')}
          </Link>
          <Link to="/pricing/loyalty" className="txt">
            {t('studio.nav.pricing')}
          </Link>
        </div>
        <div className="row stores">
          <a href="https://apps.apple.com/sa/app/id6821140365" target="_blank" rel="noopener noreferrer">
            <img src="/app-store-badge.svg" alt={t('landing.appStore')} width="120" height="40" className="h-12 w-auto" />
          </a>
          <a href="https://play.google.com/store/apps/details?id=sa.mirqam.points" target="_blank" rel="noopener noreferrer">
            <img
              src={locale === 'ar' ? '/google-play-ar.png' : '/google-play-en.png'}
              alt={t('landing.googlePlay')}
              width="646"
              height="250"
              className="-my-2 h-16 w-auto"
            />
          </a>
        </div>
        <ul className="row proofs">
          {['proof1', 'proof3'].map((k) => (
            <li key={k}>
              <MqCheck />
              {t(`landing.${k}`)}
            </li>
          ))}
        </ul>
      </div>
      {/* The marker tells /mirqam-public-motion.js which page it is on. */}
      <figure>
        <video
          data-mirqam-landing=""
          data-mirqam-motion=""
          width={1080}
          height={1080}
          muted
          playsInline
          preload="none"
          poster="/beveled-loyalty.webp"
          aria-label={t('landing.deviceAlt')}
        >
          <source src="/beveled-loyalty.mov" type={'video/quicktime; codecs="hvc1"'} />
          <source src="/beveled-loyalty.webm" type="video/webm" />
        </video>
      </figure>
    </section>
  )
}

function LoyaltyPricing() {
  const { t, locale } = useI18n()
  return (
    <PublicShell>
      <div className="price">
        <div className="wrap priceintro" data-clear>
          <Link className="eyebrow" to="/">
            <StudioIcon name="gift" />
            {t('site.name')}
          </Link>
          <h1 id="loyalty-pricing-title">{t('studio.quote.title')}</h1>
          <p>{t('studio.pricing.body')}</p>
        </div>
        <div className="wrap customprice">
          <div className="frame" data-clear>
            <DevicePreview />
            <p>{t('studio.tour.caption')}</p>
          </div>
          <LeadForm quote />
        </div>
        <div className="wrap row more" data-clear>
          <a className="txt" href="https://mirqam.sa/demo?product=loyalty">
            {locale === 'ar' ? 'اطلب عرض سعر' : 'Request a quote'} <StudioIcon name="link" />
          </a>
          <a className="txt" href="https://mirqam.sa/pricing">
            {t('studio.pricing.platforms')}
          </a>
        </div>
        <section className="wrap includes" aria-labelledby="includes-title" data-clear>
          <div className="panel">
            <h2 id="includes-title">{t('studio.pricing.includes')}</h2>
            <p>{t('landing.loyaltyPricingBody')}</p>
            <ul>
              {['wallet', 'branches', 'pagerDiscount'].map((k) => (
                <li key={k}>
                  <StudioIcon name="check" />
                  <span>{t(`landing.loyaltyPricingBullets.${k}`)}</span>
                </li>
              ))}
            </ul>
            <div className="row">
              <Link to="/register" className="btn">
                {t('auth.startFree')}
              </Link>
              <a href={whatsapp()} target="_blank" rel="noopener noreferrer" className="btn line">
                <StudioIcon name="whatsapp" />
                {t('landing.loyaltyPricingContact')}
              </a>
              <Link to="/pricing" className="btn line">
                <StudioIcon name="bell" />
                {t('landing.loyaltyPricingPagerLink')}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  )
}

function PagerPricing() {
  const { t } = useI18n()
  const [cycle, setCycle] = useState('monthly')
  return (
    <PublicShell>
      <section id="pager" className="price" aria-labelledby="pager-title">
        <div className="wrap priceintro" data-clear>
          <Link className="eyebrow" to="/">
            <StudioIcon name="bell" />
            {t('pager.kicker')}
          </Link>
          <h1 id="pager-title">{t('landing.pricingTitle')}</h1>
          <p>{t('pager.subtitle')}</p>
        </div>
        <div className="wrap rates" data-clear>
          <div className="controls row">
            <CycleSwitch cycle={cycle} onChange={setCycle} />
          </div>
          <PagerPlanCards
            cycle={cycle}
            action={() => (
              <Link to="/register?next=/app/billing" className="btn">
                {t('pager.cta')}
              </Link>
            )}
          />
          <PagerFinePrint />
        </div>
        <div className="wrap row more" data-clear>
          <Link className="txt" to="/pricing/loyalty">
            {t('landing.loyaltyPricingTitle')} <StudioIcon name="gift" />
          </Link>
          <Link className="txt" to="/">
            {t('landing.backToFeatures')}
          </Link>
        </div>
      </section>
    </PublicShell>
  )
}

function Home() {
  const { t } = useI18n()
  useEffect(() => {
    if (document.querySelector('script[src="/mirqam-public-motion.js"]')) return
    const script = document.createElement('script')
    script.src = '/mirqam-public-motion.js'
    document.head.append(script)
  }, [])
  // The app replaces the server-rendered markup, so the browser's own jump to /#faq is lost.
  useEffect(() => {
    const { hash } = window.location
    if (/^#[a-z]+$/.test(hash)) document.querySelector(hash)?.scrollIntoView({ behavior: 'instant' })
  }, [])
  return (
    <PublicShell>
      <Hero />
      <Tour />
      <Features />
      <section className="quote">
        <div className="wrap between">
          <div data-clear>
            <h2>{t('studio.quote.title')}</h2>
            <p>{t('studio.quote.body')}</p>
          </div>
          <Link className="btn dark" to="/pricing/loyalty">
            <StudioIcon name="tag" />
            <span>{t('studio.nav.pricing')}</span>
          </Link>
        </div>
      </section>
      <PagerEntry />
      <Faq />
      <StartNow />
      <section id="contact" className="contact">
        <div className="wrap">
          <div data-clear>
            <span className="eyebrow">
              <StudioIcon name="chat" />
              {t('studio.nav.contact')}
            </span>
            <h2>
              {t('studio.contact.title')} <em>{t('studio.contact.accent')}</em>
            </h2>
            <p>{t('studio.contact.body')}</p>
          </div>
          <LeadForm />
        </div>
      </section>
    </PublicShell>
  )
}

/* Three public pages: the landing, /pricing (Mirqam Pager plans) and /pricing/loyalty. */
export default function Landing({ pricingOnly = false, pricingLoyalty = false }) {
  if (pricingLoyalty || pricingOnly === 'loyalty') return <LoyaltyPricing />
  if (pricingOnly) return <PagerPricing />
  return <Home />
}
