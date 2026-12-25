/* Runs before first paint (external file so the CSP needs no 'unsafe-inline'). */
;(() => {
  const html = document.documentElement
  html.dataset.theme = 'light'
  try {
    const locale = localStorage.getItem('mirqam-locale') === 'en' ? 'en' : 'ar'
    html.lang = locale
    html.dir = locale === 'ar' ? 'rtl' : 'ltr'
  } catch {
    /* The document defaults to Arabic when storage is unavailable. */
  }
})()
