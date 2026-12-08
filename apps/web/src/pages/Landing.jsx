import { Logo, MqCheck, MqCoins, MqGift, MqPass, MqScan, MqShieldCheck, Pattern } from '@mirqam/ui'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CycleSwitch, PagerFinePrint, PagerPlanCards } from '../components/PagerPlans.jsx'
import PassPreview from '../components/PassPreview.jsx'
import PublicShell from '../components/PublicShell.jsx'
import { useI18n } from '../i18n/index.jsx'

export default function Landing({ pricingOnly = false, pricingLoyalty = false }) {
  useEffect(() => {
    if (pricingOnly || pricingLoyalty || document.querySelector('script[src="/mirqam-public-motion.js"]')) return
    const script = document.createElement('script')
    script.src = '/mirqam-public-motion.js'
    document.head.append(script)
  }, [pricingOnly, pricingLoyalty])
  const { t, locale } = useI18n()
  const ar = locale === 'ar'
  const [cycle, setCycle] = useState('monthly')
  const features = [
    { icon: MqPass, key: 'passes' },
    { icon: MqCoins, key: 'programs' },
    { icon: MqScan, key: 'cashier' },
    { icon: MqGift, key: 'giftCards' },
    { icon: MqShieldCheck, key: 'trust' },
  ]
  if (pricingLoyalty || pricingOnly === 'loyalty') {
    return (
      <PublicShell>
        <div className="mx-auto max-w-[1040px] px-6 pt-6">
          <Link to="/" className="font-bold text-accent">
            {t('landing.backToFeatures')}
          </Link>
        </div>
        <section className="mx-auto max-w-[1040px] px-6 py-12" aria-labelledby="loyalty-pricing-title">
          <div className="mq-card p-8 sm:p-10">
            <p className="text-xs font-bold text-accent">{t('landing.loyaltyPricingKicker')}</p>
            <h1 id="loyalty-pricing-title" className="mt-3 text-[clamp(28px,3.2vw,42px)] font-bold leading-snug tracking-[-0.8px]">
              {t('landing.loyaltyPricingTitle')}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-loose text-muted">{t('landing.loyaltyPricingBody')}</p>
            <ul className="mt-6 grid gap-3 text-sm">
              {['wallet', 'branches', 'pagerDiscount'].map((k) => (
                <li key={k} className="flex items-start gap-2.5">
                  <MqCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>{t(`landing.loyaltyPricingBullets.${k}`)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="https://mirqam.sa/demo?product=loyalty"
                className="inline-flex min-h-12 items-center rounded-[15px] bg-primary px-6 font-bold text-on-primary hover:bg-primary-hover"
              >
                {ar ? 'اطلب عرض سعر' : 'Request a quote'}
              </a>
              <Link to="/register" className="inline-flex min-h-12 items-center rounded-[15px] border border-line bg-surface px-6 font-bold hover:bg-soft">
                {t('auth.startFree')}
              </Link>
              <a
                href="https://wa.me/966552090433"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center rounded-[15px] border border-line bg-surface px-6 font-bold hover:bg-soft"
              >
                {t('landing.loyaltyPricingContact')}
              </a>
              <Link
                to="/pricing"
                className="inline-flex min-h-12 items-center rounded-[15px] border border-line bg-surface px-6 font-bold text-accent hover:bg-soft"
              >
                {t('landing.loyaltyPricingPagerLink')}
              </Link>
            </div>
          </div>
        </section>
      </PublicShell>
    )
  }
  if (pricingOnly) {
    return (
      <PublicShell>
        <div className="mx-auto max-w-[1040px] px-6 pt-6">
          <Link to="/" className="font-bold text-accent">
            {t('landing.backToFeatures')}
          </Link>
        </div>
        <section id="pager" className="mx-auto max-w-[1040px] scroll-mt-20 px-6 py-12" aria-labelledby="pager-title">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <p className="text-xs font-bold text-accent">{t('pager.kicker')}</p>
            <h1 id="pager-title" className="mt-3 text-[clamp(28px,3.2vw,42px)] font-bold leading-snug tracking-[-0.8px]">
              {t('landing.pricingTitle')}
            </h1>
            <p className="mt-3 text-sm leading-loose text-muted">{t('pager.subtitle')}</p>
            <div className="mt-6">
              <CycleSwitch cycle={cycle} onChange={setCycle} />
            </div>
          </div>
          <PagerPlanCards
            cycle={cycle}
            action={() => (
              <Link
                to="/register?next=/app/billing"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-[15px] bg-primary px-6 font-bold text-on-primary hover:bg-primary-hover"
              >
                {t('pager.cta')}
              </Link>
            )}
          />
          <PagerFinePrint />
        </section>
      </PublicShell>
    )
  }
  return (
    <PublicShell>
      <section className="relative overflow-hidden mq-public-hero">
        <style>{`
@media(max-width:680px){
  .mq-public-hero h1{font-size:clamp(31px,8vw,43px);line-height:1.24;margin-block:12px;text-wrap:balance}
  .mq-public-hero .mq-primary-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-inline-size:450px;margin-block-start:18px}
  .mq-public-hero .mq-primary-actions>*{min-inline-size:0;min-block-size:46px;text-align:center;justify-content:center;padding-inline:8px;font-size:.88rem}
}

.mq-device-hero{display:grid;place-items:center;padding:18px 12px 28px;margin:0;min-width:0;perspective:1000px;background:radial-gradient(ellipse at center,#1c9ea630,transparent 70%)}
.mq-beveled-device{display:block;width:min(100%,420px);height:auto;aspect-ratio:1;background:transparent}
.mq-device-frame{display:block;position:relative;width:min(218px,82%);padding:8px;background:linear-gradient(145deg,#73909a,#233843 21%,#111e30 64%);border:1px solid #69868e;border-radius:32px;box-shadow:3px 5px #52707d,6px 9px #233745,12px 24px 35px #10283645;transform:rotateY(-13deg) rotateX(6deg) rotateZ(3deg)}
.mq-device-frame img{display:block;width:100%;height:auto;border-radius:24px;background:#eaf2f3}
.mq-device-frame::after{content:'';position:absolute;top:4px;left:50%;width:3px;height:3px;border-radius:50%;background:#819bab}
@media(max-width:720px){.mq-device-frame{width:min(166px,76%);padding:6px;border-radius:20px;transform:rotateY(-7deg) rotateX(3deg) rotateZ(1deg)}.mq-device-frame img{border-radius:14px}}
@media(prefers-reduced-motion:no-preference){.mq-device-frame{animation:show-mirqam-device .65s ease-out backwards}}
@keyframes show-mirqam-device{from{opacity:0;translate:0 12px;scale:.95}to{opacity:1;translate:none;scale:1}}`}</style>
        <div className="mx-auto grid max-w-[1240px] items-center gap-6 px-5 pb-6 pt-6 sm:px-6 sm:pt-10 lg:gap-14 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-accent">
              <i className="h-1.5 w-1.5 rotate-45 bg-brand-500" aria-hidden="true" />
              {t('landing.eyebrow')}
            </span>
            <h1 className="mt-6 text-[clamp(36px,4.6vw,62px)] font-bold leading-[1.35] tracking-[-1.5px]">
              {t('landing.title')} <span className="text-accent">{t('landing.titleAccent')}</span>
            </h1>
            <p className="mt-4 max-w-[510px] text-[17px] leading-relaxed text-muted">
              {ar ? 'خلّ عميلك يرجع عشان يكمل نقاطه أو أختامه. بطاقته في محفظة جواله، ورصيده يتحدث من الكاشير بعد الشراء.' : t('landing.subtitle')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3 mq-primary-actions">
              <Link
                to="/register"
                className="inline-flex min-h-12 items-center rounded-[15px] bg-primary px-6 font-bold text-on-primary shadow-card hover:bg-primary-hover"
              >
                {t('auth.startFree')}
              </Link>
              <Link to="/login" className="inline-flex min-h-12 items-center rounded-[15px] border border-line bg-surface px-6 font-bold hover:bg-soft">
                {t('auth.login')}
              </Link>
            </div>
            <Link to="/pricing/loyalty" className="mt-3 inline-flex min-h-11 items-center font-bold text-accent">
              {ar ? 'تسعير مرقام ولاء' : 'Loyalty pricing'}
            </Link>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href="https://apps.apple.com/sa/app/id6821140365"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-[12px] transition-transform hover:-translate-y-0.5"
              >
                <img src="/app-store-badge.svg" alt={t('landing.appStore')} width="120" height="40" className="h-12 w-auto" />
              </a>
              <a
                href="https://play.google.com/store/apps/details?id=sa.mirqam.points"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-[12px] transition-transform hover:-translate-y-0.5"
              >
                <img
                  src={locale === 'ar' ? '/google-play-ar.png' : '/google-play-en.png'}
                  alt={t('landing.googlePlay')}
                  width="646"
                  height="250"
                  className="-my-2 h-16 w-auto"
                />
              </a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              {['proof1', 'proof3'].map((k) => (
                <li key={k} className="flex items-center gap-1.5">
                  <MqCheck className="h-4 w-4 text-accent" />
                  {t(`landing.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <figure className="mq-device-hero">
            <video
              data-mirqam-landing=""
              data-mirqam-motion=""
              className="mq-beveled-device"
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
        </div>
      </section>

      <style>{`
.mq-site-intro{display:none}
@media(prefers-reduced-motion:no-preference){.mq-site-intro{display:grid;place-items:center;position:fixed;inset:0;z-index:200;pointer-events:none;background:radial-gradient(ellipse min(55vw,620px) min(65vh,640px) at 51% 52%,#55e0e8,#169ebd 32%,#c5edf0 68%,#f5f7f7);animation:mq-site-intro .82s both}.mq-site-intro img,.mq-site-intro>svg{display:block;width:clamp(106px,16vw,158px);height:auto;max-height:142px;object-fit:contain}.mq-site-intro img{opacity:0;animation:mq-site-mark .48s ease-out forwards}}
@keyframes mq-site-intro{0%,45%{opacity:1;visibility:visible}100%{opacity:0;visibility:hidden}}
@keyframes mq-site-mark{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:none}}

body .mirqam-wa-wrap{left:max(16px,env(safe-area-inset-left));right:auto;bottom:max(16px,calc(env(safe-area-inset-bottom) + 6px));max-width:calc(100vw - 32px);line-height:1.5}
body .mirqam-wa-wrap>.mirqam-wa{position:relative;width:auto;height:auto;min-width:0;min-height:48px;box-sizing:border-box;padding:9px 16px;display:inline-flex;align-items:center;gap:10px;border:1px solid #17949a59;border-radius:999px;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);color:#0d1f33;box-shadow:0 10px 30px -10px #17949a85;text-decoration:none;font:inherit;font-size:.875rem;font-weight:700;direction:rtl}
body .mirqam-wa-wrap>.mirqam-wa:is(:hover,:focus-visible){background:#fff;outline:2px solid #137f85;outline-offset:3px}
body .mirqam-wa-wrap>.mirqam-wa svg,body .mirqam-wa-tip{display:none}
body .mirqam-wa-wrap>.mirqam-wa::before{content:'';position:static;inset:auto;border:0;flex:0 0 9px;height:9px;border-radius:50%;background:#25d366;animation:mq-wa-dot 2.4s ease-out infinite;filter:none}
body .mirqam-wa-wrap>.mirqam-wa::after{content:'اسأل مرقام على واتساب';position:static;inset:auto;border:0;border-radius:0;background:none;box-shadow:none;animation:none;opacity:1;transform:none;white-space:nowrap}
html[lang="en"] body .mirqam-wa-wrap>.mirqam-wa{direction:ltr}
html[lang="en"] body .mirqam-wa-wrap>.mirqam-wa::after{content:'Chat with Mirqam'}
:where([data-theme="dark"],.dark) body .mirqam-wa-wrap>.mirqam-wa,body.dark .mirqam-wa-wrap>.mirqam-wa{background:#102839f5;color:#f0ffff;border-color:#61c0c877}
@keyframes mq-wa-dot{0%{box-shadow:0 0 0 0 #25d36699}75%,100%{box-shadow:0 0 0 9px #25d36600}}
@media(prefers-reduced-motion:reduce){body .mirqam-wa-wrap>.mirqam-wa::before{animation:none}}
`}</style>
      <div className="mq-site-intro" aria-hidden="true">
        <Logo className="mq-site-intro-mark" alt="" />
      </div>
      <section className="mx-auto max-w-[1240px] px-6 py-12" aria-labelledby="features-title">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-xs font-bold text-accent">{t('landing.featuresKicker')}</p>
          <h2 id="features-title" className="mt-3 text-[clamp(28px,3.2vw,42px)] font-bold leading-snug tracking-[-0.8px]">
            {t('landing.featuresTitle')}
          </h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, key }) => (
            <article key={key} className="mq-card p-7 transition hover:-translate-y-1">
              <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-accent">
                <Icon className="h-[22px] w-[22px]" />
              </span>
              <h3 className="text-lg font-bold">{t(`landing.features.${key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t(`landing.features.${key}.body`)}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[900px] overflow-hidden px-6 py-10" aria-label={t('landing.previewTitle')}>
        <div className="relative flex justify-center">
          <div className="pointer-events-none absolute -inset-10 text-brand-500" aria-hidden="true">
            <Pattern variant="diamonds" opacity={0.09} />
          </div>
          <div className="relative grid w-full max-w-[380px] gap-5">
            <PassPreview
              className="mp-float"
              merchant={t('landing.demoMerchant')}
              programName={t('landing.demoProgram')}
              type="stamps"
              balance={7}
              stampsRequired={10}
              memberName={t('landing.demoMember')}
              labels={{ balance: t('pass.stamps'), member: t('pass.member') }}
            />
            <div className="mq-card ms-auto flex w-fit items-center gap-3 px-4 py-3 text-sm font-semibold">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-tint text-accent">
                <MqCoins className="h-5 w-5" />
              </span>
              <span>
                {t('landing.toastTitle')}
                <small className="block text-xs font-normal text-muted">{t('landing.toastBody')}</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="pager" className="mx-auto max-w-[1040px] scroll-mt-20 px-6 py-12" aria-labelledby="pager-title">
        <div className="mq-card p-7">
          <h2 id="pager-title" className="text-2xl font-bold">
            {t('pager.title')}
          </h2>
          <p className="mt-2 text-muted">{t('pager.subtitle')}</p>
          <Link to="/pricing" className="mt-4 inline-flex min-h-12 items-center rounded-xl border border-line px-5 font-bold text-accent">
            {ar ? 'باقات البيجر وأسعاره' : 'Pager plans and prices'}
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-6 pt-8">
        <div className="mp-welcome relative overflow-hidden rounded-[28px] px-8 py-12 text-white sm:px-14">
          <Pattern variant="diamonds" opacity={0.08} className="text-brand-300" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-[clamp(24px,3vw,36px)] font-bold leading-snug">{t('landing.ctaTitle')}</h2>
              <p className="mt-3 text-sm leading-loose text-navy-200">{t('landing.ctaBody')}</p>
            </div>
            <Link to="/register" className="inline-flex min-h-12 items-center rounded-[15px] bg-white px-6 font-bold text-navy-900 hover:bg-brand-50">
              {t('auth.startFree')}
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
