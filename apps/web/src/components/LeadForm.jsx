/* Contact / quote request. Nothing is sent to our servers: the visitor reviews the message
   and sends it from their own WhatsApp. The last step stays a real wa.me link, which is what
   the consented click measurement (public/marketing-consent.js) counts. */
import { useRef, useState } from 'react'
import { useI18n } from '../i18n/index.jsx'
import { whatsapp } from '../lib/contact.js'
import StudioIcon from './StudioIcon.jsx'

const BUSINESSES = ['online', 'food', 'retail', 'services', 'realEstate', 'other']

/** 05XXXXXXXX from any usual way of typing a Saudi mobile (Arabic digits, spaces, +966), or null. */
export function saudiMobile(value) {
  const mobile = value
    .replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))
    .replace(/[\s()-]/g, '')
    .replace(/^(?:\+|00)?966/, '0')
  return /^05\d{8}$/.test(mobile) ? mobile : null
}

/** @param {{quote?: boolean}} props quote = the pricing page's version of the form */
export default function LeadForm({ quote = false }) {
  const { t } = useI18n()
  const dialog = useRef(null)
  const [business, setBusiness] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const group = quote ? 'requests' : 'interests'
  const options = quote ? ['stamps', 'points', 'gifts', 'help', 'general'] : ['cards', 'members', 'rewards', 'general']

  function review(e) {
    e.preventDefault()
    const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, v.trim()]))
    const mobile = saudiMobile(f.phone)
    const problem = !f.person
      ? t('studio.lead.errName')
      : !mobile
        ? t('studio.lead.errPhone')
        : !f.business
          ? t('studio.lead.errBusiness')
          : f.business === 'other' && !f.other
            ? t('studio.lead.errOther')
            : ''
    setError(problem)
    if (problem) return
    setMessage(
      [
        t(quote ? 'studio.lead.msgQuote' : 'studio.lead.msgContact', { name: f.person }),
        t('studio.lead.msgBusiness', {
          business: f.business === 'other' ? f.other : t(`studio.lead.businesses.${f.business}`),
          interest: t(`studio.lead.${group}.${f.service}`),
        }),
        f.size && t('studio.lead.msgBranches', { n: f.size }),
        t('studio.lead.msgPhone', { phone: mobile }),
      ]
        .filter(Boolean)
        .join('\n'),
    )
    dialog.current.showModal()
  }

  // The address stays free of the name and number: Google's tag records outbound link addresses.
  const openChat = (event) => {
    event.preventDefault()
    window.open(whatsapp(message), '_blank', 'noopener')
  }

  return (
    <>
      <form method="dialog" className="lead panel stack" autoComplete="off" onSubmit={review} noValidate>
        <h2>{t(quote ? 'studio.lead.quoteTitle' : 'studio.lead.contactTitle')}</h2>
        <div className="duo">
          <label>
            {t('studio.lead.name')}
            <input name="person" required maxLength={45} placeholder={t('studio.lead.namePlaceholder')} />
          </label>
          <label>
            {t('studio.lead.phone')}
            <input type="tel" dir="ltr" name="phone" placeholder="05X XXX XXXX" required inputMode="tel" maxLength={18} />
          </label>
        </div>
        <label>
          {t('studio.lead.business')}
          <select name="business" required value={business} onChange={(e) => setBusiness(e.target.value)}>
            <option value="">{t('studio.lead.choose')}</option>
            {BUSINESSES.map((b) => (
              <option key={b} value={b}>
                {t(`studio.lead.businesses.${b}`)}
              </option>
            ))}
          </select>
        </label>
        {business === 'other' && (
          <label>
            {t('studio.lead.other')}
            <input name="other" maxLength={80} required />
          </label>
        )}
        <div className="duo">
          <label>
            {t(quote ? 'studio.lead.request' : 'studio.lead.interest')}
            <select name="service">
              {options.map((o) => (
                <option key={o} value={o}>
                  {t(`studio.lead.${group}.${o}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('studio.lead.branches')} <small>{t('studio.lead.optional')}</small>
            <input name="size" type="number" min="1" max="1000000" placeholder={t('studio.lead.branchesPlaceholder')} />
          </label>
        </div>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn action">
          <span>{t('studio.lead.review')}</span>
        </button>
        <p className="small muted center">{t('studio.lead.note')}</p>
      </form>
      <dialog ref={dialog} className="review" aria-labelledby="lead-review-title">
        <div className="stack">
          <div className="between">
            <h2 id="lead-review-title">{t('studio.lead.dialogTitle')}</h2>
            <button type="button" className="tool" aria-label={t('common.close')} onClick={() => dialog.current.close()}>
              <StudioIcon name="close" />
            </button>
          </div>
          <p className="letter">{message}</p>
          <a className="btn" href={whatsapp()} onClick={openChat} target="_blank" rel="noopener noreferrer">
            <StudioIcon name="whatsapp" />
            {t('studio.lead.send')}
          </a>
          <button type="button" className="btn line" onClick={() => dialog.current.close()}>
            {t('studio.lead.edit')}
          </button>
        </div>
      </dialog>
    </>
  )
}
