import { useI18n } from '../i18n/index.jsx'

/* "Accepted payment methods" strip for the public footer (website only).
   Live methods only: mada, Visa, Mastercard, Apple Pay, Tamara. The files in
   /public/payment-methods are the official brand artwork copied byte-for-byte
   from the Mirqam billing assets — never redraw, recolour, crop or stretch
   them. The chips are deliberately literal white (not a theme token) so each
   mark keeps its brand colours in dark mode; width/height reserve the box and
   CSS only sets the height. */
const METHODS = [
  { key: 'mada', src: '/payment-methods/mada.svg', w: 96, h: 64 },
  { key: 'visa', src: '/payment-methods/visa.svg', w: 96, h: 64 },
  { key: 'mastercard', src: '/payment-methods/mastercard.svg', w: 96, h: 64 },
  { key: 'applePay', src: '/payment-methods/apple-pay.png', w: 260, h: 140 },
]

export default function PaymentMethods() {
  const { t, locale } = useI18n()
  const items = [
    ...METHODS,
    {
      key: 'tamara',
      src: locale === 'ar' ? '/payment-methods/tamara-ar.png' : '/payment-methods/tamara.png',
      w: 296,
      h: 96,
    },
  ]
  return (
    <section aria-labelledby="footer-payment-methods">
      <h3 id="footer-payment-methods">{t('studio.foot.pay')}</h3>
      <ul className="logos">
        {items.map((m) => (
          <li key={m.key}>
            <img src={m.src} alt={t(`footer.pay.${m.key}`)} width={m.w} height={m.h} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>
      <p className="small">{t('studio.foot.payNote')}</p>
    </section>
  )
}
