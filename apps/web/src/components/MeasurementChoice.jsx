/* The website-measurement switch on /privacy. It loads nothing from Google: it only saves the choice
   that the public pages read. The cookie carries a refusal to every mirqam.sa site. */
import { Button } from '@mirqam/ui'
import { useState } from 'react'
import { useI18n } from '../i18n/index.jsx'
import { NATIVE } from '../lib/api.js'

const KEY = 'mirqam-analytics-consent-v1'
const COOKIE = 'mirqam-measurement'

function refused() {
  try {
    if (localStorage.getItem(KEY) === 'denied') return true
  } catch {
    // storage blocked: the cookie decides
  }
  return new RegExp(`(?:^|;\\s*)${COOKIE}=off(?:;|$)`).test(document.cookie)
}

function save(off) {
  try {
    localStorage.setItem(KEY, off ? 'denied' : 'granted')
  } catch {
    // storage blocked: the cookie carries the choice
  }
  const shared = location.hostname.endsWith('mirqam.sa') ? '; Domain=.mirqam.sa' : ''
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Safari and Firefox.
  document.cookie = `${COOKIE}=off; Path=/${shared}; SameSite=Lax; Secure; Max-Age=${off ? 31536000 : 0}`
  if (off) {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0]
      if (name !== '_ga' && !name.startsWith('_ga_') && !name.startsWith('_gcl_')) continue
      for (const domain of ['', `; Domain=${location.hostname}`, shared]) {
        // biome-ignore lint/suspicious/noDocumentCookie: same as above.
        document.cookie = `${name}=; Max-Age=0; Path=/${domain}; SameSite=Lax; Secure`
      }
    }
  }
  window.dispatchEvent(new Event('mirqam:measurement-choice'))
}

export default function MeasurementChoice() {
  const { t } = useI18n()
  const [off, setOff] = useState(() => typeof document !== 'undefined' && refused())
  // The phone apps never load website measurement.
  if (NATIVE) return null
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          save(!off)
          setOff(!off)
        }}
      >
        {t(off ? 'legal.measurementStart' : 'legal.measurementStop')}
      </Button>
      <span role="status" className="text-sm text-muted">
        {t(off ? 'legal.measurementOff' : 'legal.measurementOn')}
      </span>
    </div>
  )
}
