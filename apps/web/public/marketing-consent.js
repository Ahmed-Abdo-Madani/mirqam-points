/* Public-site measurement only. Never inspect forms, identity, or application data.
   On by default; a visitor turns it off on the privacy page (measurement-choice.js). */
;(() => {
  'use strict'
  // Website measurement must never execute in a native WebView, even from a copied public page.
  if (['capacitor:', 'ionic:'].includes(location.protocol) || window.Capacitor?.isNativePlatform?.() || (location.hostname === 'localhost' && window.Capacitor))
    return
  if (/^MirqamNative\//.test(navigator.userAgent || '')) return
  const script = document.currentScript
  const container = script?.dataset.container
  const measurement = script?.dataset.measurement
  // Google Ads conversion measurement (account 454-414-9956).
  const adsId = 'AW-18506044918'
  const adsLead = adsId + '/l3dLCOHx_68dEParr_hE'
  const adsActions = ['signup_click', 'contact_whatsapp_click', 'contact_phone_click', 'contact_email_click']
  const publicPage = () => location.pathname === '/' || location.pathname === '/mirqam-marketing.html' || /^\/blog\/[a-z0-9-]+\.html$/.test(location.pathname)
  if (!container || !measurement || !publicPage()) return
  const key = 'mirqam-analytics-consent-v1'
  let loaded = false
  const read = () => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  }
  // The cookie carries a refusal from the privacy page of any mirqam.sa site.
  const refused = () => read() === 'denied' || /(?:^|;\s*)mirqam-measurement=off(?:;|$)/.test(document.cookie)
  const cleanReferrer = () => {
    try {
      return new URL(document.referrer).origin + '/'
    } catch {
      return ''
    }
  }
  window.dataLayer = window.dataLayer || []
  const gtag = function () {
    window.dataLayer.push(arguments)
  }
  const denied = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
  const granted = { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' }
  // In these countries nothing is stored on the device unless the visitor turned measurement on.
  const eeaRegions = [
    'AT',
    'BE',
    'BG',
    'HR',
    'CY',
    'CZ',
    'DK',
    'EE',
    'FI',
    'FR',
    'DE',
    'GR',
    'HU',
    'IS',
    'IE',
    'IT',
    'LV',
    'LI',
    'LT',
    'LU',
    'MT',
    'NL',
    'NO',
    'PL',
    'PT',
    'RO',
    'SK',
    'SI',
    'ES',
    'SE',
    'GB',
  ]
  gtag('consent', 'default', { ...denied, region: eeaRegions })
  gtag('consent', 'default', refused() ? denied : granted)
  const load = () => {
    if (read() === 'granted') gtag('consent', 'update', granted)
    if (loaded) return
    loaded = true
    const page = new URL(location.origin + location.pathname)
    // Campaign labels are explicit marketing metadata, not arbitrary URL parameters.
    for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const value = new URLSearchParams(location.search).get(name)
      if (value && /^[a-zA-Z0-9_-]{1,80}$/.test(value)) page.searchParams.set(name, value)
    }
    gtag('set', {
      page_location: page.href,
      page_referrer: cleanReferrer(),
      cookie_domain: location.hostname,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    })
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    const tag = document.createElement('script')
    tag.async = true
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(container)
    document.head.append(tag)
    // Ads tag: conversion counting only; no ad personalization or Google signals.
    const adsTag = document.createElement('script')
    adsTag.async = true
    adsTag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(adsId)
    document.head.append(adsTag)
    gtag('js', new Date())
    gtag('config', adsId, { allow_google_signals: false, allow_ad_personalization_signals: false })
  }
  const sync = () => {
    const off = refused()
    window['ga-disable-' + measurement] = off || !publicPage()
    window['ga-disable-' + adsId] = off
    if (!off) {
      if (publicPage()) load()
      return
    }
    gtag('consent', 'update', denied)
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0]
      if (name === '_ga' || name.startsWith('_ga_')) document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + location.hostname + '; SameSite=Lax; Secure'
    }
  }
  // Sign-in and the account open in the same document: page measurement stops once the visitor leaves the public pages.
  for (const name of ['pushState', 'replaceState']) {
    const original = history[name]
    history[name] = function () {
      const result = original.apply(this, arguments)
      sync()
      return result
    }
  }
  for (const name of ['popstate', 'pageshow', 'mirqam:measurement-choice']) window.addEventListener(name, sync)
  sync()
  // The floating call/WhatsApp buttons live in a shadow root, where event.target is only the host
  // element: read the link from the composed path, or those clicks are never counted.
  const linkOf = (event) => event.composedPath?.().find((node) => node?.tagName === 'A' && node.href) || event.target?.closest?.('a[href]')
  // Capture phase: the SPA router changes the path while the click bubbles, before a bubbling listener would run.
  document.addEventListener(
    'click',
    (event) => {
      if (refused() || !publicPage()) return
      const anchor = linkOf(event)
      if (!anchor) return
      let target
      try {
        target = new URL(anchor.href)
      } catch {
        return
      }
      let action
      if (
        target.origin === location.origin &&
        (['/register', '/signup'].includes(target.pathname) ||
          (target.pathname === '/auth' && !target.searchParams.has('login')) ||
          (target.pathname === '/login' && target.searchParams.get('mode') === 'signup') ||
          (target.pathname === '/app' && target.hash === '#register'))
      )
        action = 'signup_click'
      else if (target.origin === location.origin && ['/auth', '/login', '/app'].includes(target.pathname)) action = 'login_click'
      else if (target.protocol === 'mailto:') action = 'contact_email_click'
      else if (target.protocol === 'tel:') action = 'contact_phone_click'
      else if (['wa.me', 'api.whatsapp.com'].includes(target.hostname)) action = 'contact_whatsapp_click'
      else if (target.origin === location.origin && target.pathname === '/blog/index.html') action = 'view_blog'
      if (action)
        gtag('event', action, {
          send_to: measurement,
          page_location: location.origin + location.pathname,
          page_referrer: cleanReferrer(),
          transport_type: 'beacon',
        })
      if (adsActions.includes(action)) gtag('event', 'conversion', { send_to: adsLead, value: 1.0, currency: 'SAR', transport_type: 'beacon' })
    },
    true,
  )
})()
