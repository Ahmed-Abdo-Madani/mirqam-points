/* Mirqam public websites | one 40% contact offer per product */
;(() => {
  const page = document.documentElement
  const ua = navigator.userAgent || ''
  if (
    window.top !== window ||
    window.MirqamShell ||
    window.ReactNativeWebView ||
    window.webkit?.messageHandlers?.mirqamShell ||
    /MirqamNative\/|;\s*wv\)/.test(ua) ||
    (/iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua) && !/Safari|CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) ||
    page.dataset.mirqamWebContact === '0' ||
    page.hasAttribute('data-offer-ready')
  )
    return

  const products = {
    suite: ['مرقام', 'Mirqam', 'وش يحتاج نشاطك؟ كلّمنا وخذ خصمك على النظام المناسب لك.', 'Tell us what you need and claim your discount.'],
    pos: [
      'مرقام محاسبي',
      'Mirqam Mohasbi',
      'من أول طلب إلى إقفال الوردية، خذ خصمك على نظام مطعمك.',
      'Claim your discount on the system that runs your restaurant.',
    ],
    b2b: ['مرقام فواتير', 'Mirqam Invoicing', 'حوّل عرض السعر إلى فاتورة. كلّمنا وخذ خصمك.', 'Turn quotes into invoices. Contact us for your discount.'],
    bot: ['مرقام بوت', 'Mirqam Bot', 'اجمع محادثات واتساب في مكان واحد. اطلب خصمك لفريقك.', 'Bring your WhatsApp chats together. Claim your team’s offer.'],
    aqar: [
      'مرقام عقار',
      'Mirqam Aqar',
      'تابع كل عقار من أول استفسار إلى إتمام الصفقة. اطلب خصم مكتبك.',
      'Track properties from enquiry to closing. Claim your office’s offer.',
    ],
    pager: [
      'مرقام بيجر',
      'Mirqam Pager',
      'نبّه عميلك على جواله أول ما يجهز طلبه. اطلب خصم البيجر.',
      'Notify customers when orders are ready. Claim your Pager discount.',
    ],
    loyalty: [
      'مرقام ولاء',
      'Mirqam Loyalty',
      'خلّ بطاقة الولاء في محفظة عميلك. كلّمنا وخذ خصمك.',
      'Put loyalty cards in customers’ mobile wallets. Claim your discount.',
    ],
    store: ['مرقام متجر', 'Mirqam Store', 'استقبل طلبات عملائك من متجرك مباشرة. اطلب خصمك.', 'Take orders directly from your store. Claim your discount.'],
    marketing: ['مرقام تسويق', 'Mirqam Marketing', 'اعرف أي حملة جابت لك مبيعات. كلّمنا وخذ خصمك.', 'See which campaigns drive sales. Claim your discount.'],
    driver: [
      'مرقام درايفر',
      'Mirqam Driver',
      'تابع التوصيل من المتجر إلى باب العميل. اطلب خصمك.',
      'Track deliveries from store to doorstep. Claim your discount.',
    ],
    dev: [
      'مرقام للتطوير',
      'Mirqam Development',
      'عندك فكرة لموقع أو تطبيق؟ كلّمنا وخذ خصم مشروعك.',
      'Planning a website or app? Ask for your project discount.',
    ],
    notify: [
      'إشعارات مرقام',
      'Mirqam Notifications',
      'وصّل تحديثات الطلب لعميلك على واتساب. اطلب خصمك.',
      'Send order updates through WhatsApp. Claim your discount.',
    ],
  }
  const services = new Map(
    Object.entries({
      '/': 'suite',
      '/pricing': 'suite',
      '/solutions': 'suite',
      '/demo': 'suite',
      '/services/annual-offer': 'suite',
      '/services/whatsapp-notifications': 'notify',
      '/services/restaurant-pos': 'pos',
      '/services/whatsapp-business': 'bot',
      '/services/real-estate-crm': 'aqar',
      '/services/restaurant-pager': 'pager',
      '/services/customer-loyalty': 'loyalty',
      '/services/store-analytics': 'marketing',
      '/services/delivery-management': 'driver',
      '/services/customization': 'dev',
      '/services/online-ordering': 'store',
      '/order': 'store',
      '/pricing/store': 'store',
    }),
  )
  function productForPage() {
    const host = location.hostname.replace(/^www\./, '')
    const path =
      location.pathname
        .replace(/^\/(en|ar)(?=\/|$)/, '')
        .replace(/\/+$/, '')
        .replace(/\.html$/, '') || '/'
    if (/^#\/?(login|signup|auth|register|checkout|admin|dashboard|app)\b/i.test(location.hash)) return
    if (host === 'mirqam.sa') return services.get(path)
    if (host === 'loyalty.mirqam.sa') {
      if (path === '/pricing' || path === '/pager' || (path === '/' && location.hash === '#pager')) return 'pager'
      if (path === '/' || path === '/pricing/loyalty') return 'loyalty'
      return
    }
    if (host === 'pos.mirqam.sa' || host === 'b2b.mirqam.sa') {
      const campaign = path.match(/^\/lp\/(pos|b2b|suite)(\/|$)/)
      if (campaign) return campaign[1]
      if (['/', '/pricing', '/tamara', '/zatca'].includes(path)) return host.split('.')[0]
      return
    }
    if (host === 'dev.mirqam.sa' && /^\/(services|sectors|process)(\/|$)/.test(path)) return 'dev'
    if (/^(bot|marketing|driver|aqar|dev)\.mirqam\.sa$/.test(host) && ['/', '/index', '/pricing', '/mirqam-marketing'].includes(path)) return host.split('.')[0]
  }

  const number = '966137258572'
  const duration = 3575
  const delay = 10000
  const seen = new Set()
  const logo =
    'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPHN2ZyB2ZXJzaW9uPSIxLjEiIGlkPSJMYXllcl8xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB4PSIwcHgiIHk9IjBweCIKCSB2aWV3Qm94PSIwIDAgNzE0LjcgNTIwLjIiIHN0eWxlPSJlbmFibGUtYmFja2dyb3VuZDpuZXcgMCAwIDcxNC43IDUyMC4yOyIgeG1sOnNwYWNlPSJwcmVzZXJ2ZSI+CjxzdHlsZSB0eXBlPSJ0ZXh0L2NzcyI+Cgkuc3Qwe2ZpbGw6IzE5MjY0MDt9Cgkuc3Qxe2ZpbGw6I0ZGRkZGRjt9Cgkuc3Qye2ZpbGw6IzE3OTQ5QTt9Cjwvc3R5bGU+CjxnPgoJPHBhdGggY2xhc3M9InN0MCIgZD0iTTI5Mi4xLDc2LjJjMi4yLDIuOSwzLjYsNi4xLDUsOS4zYzguNCwxOC45LDEzLjMsMzguNywxNi40LDU5LjFjMi44LDE4LjEsNC4xLDM2LjQsNC45LDU0LjcKCQljMS40LDMzLDAuNiw2NS45LDAuOCw5OC45YzAuMSwxMi40LDAuNiwyNC43LDMuNiwzNi44YzQuNCwxNy40LDE1LDI4LjUsMzIuOCwzMS45YzEwLjgsMiwyMS40LDAsMzEuOC0zYzE5LTUuNCwzNi40LTE0LDUzLjEtMjQuNAoJCWM4LjctNS40LDE3LjMtMTEsMjQuNy0xOC4yYzIuNi0yLjUsMy45LTUuMiwzLjYtOC44Yy0xLjMtMTMuMS0xMC0yMi4xLTI0LjUtMTcuNGMtOC41LDIuNy0xNyw1LjMtMjYsNS45CgkJYy00LjgsMC4zLTkuNSwwLjEtMTQuMS0xLjNjLTExLjEtMy40LTE3LjktMTIuOC0xOC4xLTI0LjhjLTAuMy0xNC44LDMuNC0yOC44LDcuNy00Mi43YzMuMi0xMC4yLDcuMS0yMCwxMi40LTI5LjMKCQljMy41LTYuMiw3LjYtMTIuMSwxNC4zLTE1LjVjMTAuMy01LjIsMjAuMS0zLjEsMjkuNiwyLjFjMTQuNSw3LjksMjMuNiwyMC42LDI5LjgsMzUuNWM2LjgsMTYuMSw5LjgsMzMuMiw5LjEsNTAuNgoJCWMtMC45LDIxLjktNi4zLDQyLjktMTUuOCw2Mi43Yy02LjQsMTMuNC0xNiwyNC4xLTI3LjMsMzMuNWMtMTkuMiwxNS45LTQwLjQsMjguMy02NC40LDM1LjRjLTEzLjMsMy45LTI2LjgsNS43LTQwLjQsMi4yCgkJYy0xNi00LjEtMjYuOC0xNC0zMy0yOS4xYy01LjktMTQuMi03LjgtMjkuMS04LjMtNDQuM2MtMC45LTI4LjItMC4zLTU2LjQtMC42LTg0LjZjLTAuMy0yOC40LTEtNTYuOC01LjMtODQuOQoJCWMtMi45LTE4LjktNy42LTM3LjItMTUuNS01NC42Yy0wLjYtMS4yLTAuNS0yLjMsMC0zLjVjMy45LTkuNyw3LjgtMTkuNCwxMS43LTI5LjFDMjkwLjMsNzgsMjkwLjcsNzcsMjkyLjEsNzYuMnogTTQ0OS45LDI1MS41CgkJYy0yLjctMy43LTQuOC03LTcuMi0xMGMtMy41LTQuNS03LjYtOC41LTEyLjktMTFjLTYuNC0zLTEyLjEtMi0xNy4zLDIuOGMtMi4yLDIuMS00LjEsNC41LTUuNiw3LjFjLTIuNCw0LjItMi4xLDYuNCwxLjEsMTAKCQljNS40LDYsMTIuMyw2LjMsMTkuNCw1QzQzNC43LDI1NC4xLDQ0MS43LDI1MS42LDQ0OS45LDI1MS41eiIvPgoJPHBhdGggY2xhc3M9InN0MCIgZD0iTTYyMS44LDM5NC40Yy0xMi45LTMuNC0yNS4yLTguMi0zNi41LTE1LjZjLTMuMi0yLjEtNi4xLTQuNi04LjMtNy43Yy0xLTEuNC0yLjItMS43LTMuOS0xLjUKCQljLTkuOSwxLjItMTguNSw1LjctMjYuNywxMC44Yy0xMi41LDcuNy0yMi43LDE4LTMyLjYsMjguOGMtMTEuOSwxMi45LTIzLjcsMjUuOS0zNi45LDM3LjZjLTE4LDE2LjEtMzkuMSwyNS02Mi45LDI4LjEKCQljLTI0LjUsMy4yLTQ5LjIsNC4zLTczLjgsNS41Yy0yLjgsMC4xLTUuNSwwLjItOC4zLDAuM2MtMSwwLTIuMSwwLjItMi45LTFjMC4zLTIuNSwyLjQtMi43LDQuMS0zLjFjNS4zLTEuNCwxMC43LTIuNSwxNi4xLTMuOQoJCWMyNC02LjIsNDYuNC0xNi4zLDY4LjQtMjcuOGMzMy4zLTE3LjQsNjIuMS00MC43LDg4LjgtNjdjOS45LTkuOCwyMC0xOS41LDMxLjEtMjhjMTEuNy05LDI0LjQtMTYsMzguOC0yMGMxLjEtMS43LDEuNC0zLjcsMi01LjUKCQljNS45LTE2LjksMTQuNS0zMi4xLDI3LjQtNDQuN2MzLjQtMy40LDcuNC01LjksMTIuMS03LjNjOS0yLjcsMTYuNSwwLjMsMjIuOCw2LjZjNy45LDgsMTIuNSwxNy45LDE1LjMsMjguNgoJCWM3LDI2LjcsMC44LDUwLjktMTQuMSw3My40Yy0zLjksNS45LTkuMiwxMC42LTE1LjUsMTMuOUM2MjQuNywzOTQuNyw2MjMuMywzOTQuNiw2MjEuOCwzOTQuNHogTTYzNC4xLDM0NS4xCgkJYy0wLjQtNC40LTEuOC04LjEtMy40LTExLjdjLTMuMy03LjItNy41LTEzLjctMTQuOC0xNy40Yy01LjUtMi44LTEwLjktMi45LTE2LDEuMWMtNC4xLDMuMi02LjksNy40LTkuMywxMi40CgkJQzYwNS41LDMzMy41LDYxOS42LDMzOS42LDYzNC4xLDM0NS4xeiIvPgoJPHBhdGggY2xhc3M9InN0MCIgZD0iTTM2LjksNDUyLjNjLTIuNC0xLjItMi4zLTMuMi0yLjItNS4xYzAuMi05LjUsMS42LTE4LjksMy44LTI4LjJjNy40LTMwLjgsMjIuMS01Ny44LDQzLjQtODEuMwoJCWMyNS44LTI4LjQsNTcuMy00Ny4zLDk0LjQtNTdjMi40LTAuNiw0LjctMS4zLDcuNC0yLjFjMC42LTcuMiwyLjEtMTQuMyw0LTIxLjRjNC0xNC43LDkuMS0yOSwxOC4zLTQxLjRjOC4xLTExLDE4LjEtMTMuOCwzMC44LTguNwoJCWM5LjEsMy43LDE3LDkuMiwyNC4yLDE1LjhjOC43LDgsMTEuNiwxNy45LDkuMywyOS41Yy0yLjUsMTIuOS02LjUsMjUuMy0xMi45LDM2LjljLTUuNSw5LjktMTMuNSwxNi40LTI0LjEsMjAKCQljLTkuMSwzLjEtMTguNiw0LjUtMjguMSw1LjdjLTE5LjUsMi40LTM5LjEsNC40LTU3LjksMTAuNGMtMzkuMSwxMi4zLTcwLjEsMzUuMi05MC42LDcxLjNjLTguNiwxNS4xLTEzLjUsMzEuNS0xNi41LDQ4LjYKCQlDMzkuNyw0NDcuNywzOS42LDQ1MC42LDM2LjksNDUyLjN6IE0yNDIuOCwyNjYuOGMtNy40LTcuMS0xNC41LTE0LjEtMjQuMi0xNy4yYy04LjgtMi44LTE2LjcsMi42LTE3LjcsMTEuOQoJCWMtMC40LDQuMSwwLjIsOC4xLDAuNywxMi4xQzIxNS4yLDI3MS4zLDIyOC44LDI2OSwyNDIuOCwyNjYuOHoiLz4KCTxwYXRoIGNsYXNzPSJzdDIiIGQ9Ik0zODEuMiwxMjkuMmM4LjEtMTAuNCwxNi0yMC42LDI0LjYtMzAuN2M5LjgsOCwxOS4zLDE1LjcsMjguNSwyMy45YzcuOC05LjYsMTUuMi0xOS41LDIzLjktMjguOAoJCWMxMCw4LjUsMTkuMywxNy4xLDI4LjUsMjYuM2MtOC4zLDEwLTE2LjQsMTkuOC0yNSwyOS4zYy05LjMtOC4xLTE4LjMtMTYtMjcuNS0yMy45Yy03LjcsOS41LTE1LjQsMTktMjMuMywyOC43CgkJQzQwMC44LDE0NS43LDM5MS4xLDEzNy41LDM4MS4yLDEyOS4yeiIvPgoJPHBhdGggY2xhc3M9InN0MCIgZD0iTTQ2Ni4yLDE3LjhjMC42LDUuMS0zLjgsMTMuNy04LjMsMTUuOGMtMTMuNyw2LjEtMjcuNCwxMi00MS4yLDE3LjlDMzk5LjgsNTguNywzODMsNjYuMywzNjYuMyw3NAoJCWMtMS44LDAuOC0zLjUsMS44LTUuOSwyLjJjMC44LTQuNSwzLTguMiw1LjItMTEuN2MxLjktMyw0LjQtNS4yLDcuOC02LjdjMjkuNi0xMi45LDU5LjItMjUuOSw4OC43LTM4LjkKCQlDNDYzLjQsMTguMiw0NjQuNywxNy40LDQ2Ni4yLDE3Ljh6Ii8+Cgk8cGF0aCBjbGFzcz0ic3QyIiBkPSJNNjY1LjIsNDIyLjNjMC42LDUuMS0zLjgsMTMuNy04LjMsMTUuOGMtMTMuNyw2LjEtMjcuNCwxMi00MS4yLDE3LjljLTE2LjksNy4yLTMzLjYsMTQuOC01MC40LDIyLjUKCQljLTEuOCwwLjgtMy41LDEuOC01LjksMi4yYzAuOC00LjUsMy04LjIsNS4yLTExLjdjMS45LTMsNC40LTUuMiw3LjgtNi43YzI5LjYtMTIuOSw1OS4yLTI1LjksODguNy0zOC45CgkJQzY2Mi41LDQyMi43LDY2My43LDQyMS44LDY2NS4yLDQyMi4zeiIvPgo8L2c+Cjwvc3ZnPgo='
  // Join a product's marketing page and its pricing subdomain without a visitor identifier.
  function hasSeen(key) {
    if (seen.has(key)) return true
    try {
      if (localStorage.getItem(key)) return true
    } catch {}
    try {
      if (sessionStorage.getItem(key)) return true
    } catch {}
    try {
      return document.cookie.split(';').some((row) => row.trim() === key + '=1')
    } catch {
      return false
    }
  }
  function markSeen(key) {
    seen.add(key)
    try {
      localStorage.setItem(key, '1')
    } catch {}
    try {
      sessionStorage.setItem(key, '1')
    } catch {}
    try {
      document.cookie = key + '=1; Max-Age=34560000; Domain=mirqam.sa; Path=/; SameSite=Lax; Secure'
    } catch {}
  }
  function webChat(anchor, text) {
    anchor.href = 'https://wa.me/' + number + '?text=' + encodeURIComponent(text)
    anchor.target = '_blank'
    anchor.rel = 'noopener noreferrer'
  }
  function visible(selector) {
    return Array.from(document.querySelectorAll(selector)).find((node) => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden')
  }
  const oldButtons = '.mirqam-wa-wrap,a.wa[href*="wa.me"],a.wa[href*="whatsapp.com"]'
  // Leave in-page lead links alone. Restore legacy controls on SPA exit.
  function replaceFloats() {
    const changed = new Map()
    function sync() {
      document.querySelectorAll(oldButtons).forEach((el) => {
        if (!el.matches('.mirqam-wa-wrap') && getComputedStyle(el).position !== 'fixed') return
        if (!changed.has(el)) changed.set(el, [el.style.display, el.style.getPropertyPriority('display')])
        if (el.style.display !== 'none') el.style.setProperty('display', 'none', 'important')
      })
    }
    sync()
    return {
      sync,
      restore() {
        changed.forEach(([value, priority], el) => {
          el.style.setProperty('display', value, priority)
        })
      },
    }
  }
  function mount(id, en) {
    const host = document.createElement('mirqam-offer')
    const root = host.attachShadow({ mode: 'open' })
    const product = products[id][en ? 1 : 0]
    const ui = offerUI(root, en, product, products[id][en ? 3 : 2], logo)
    document.body.append(host)
    const floats = replaceFloats()
    const key = 'mq_offer40_v1_' + id
    const pending = key + '_due'
    const hello = en ? 'Hello, I’d like to know more about ' + product + '.' : 'السلام عليكم، أبي أعرف أكثر عن ' + product + '.'
    const promo = en ? 'Hello, I’d like to claim the 40% discount on ' + product + '.' : 'السلام عليكم، أبي أستفيد من خصم 40٪ على ' + product + '.'
    webChat(ui.whatsapp, hello)
    webChat(ui.waAction, promo)
    ui.phone.href = ui.callAction.href = 'tel:+' + number
    let stopped = false,
      wake,
      tick,
      deadline,
      finished = false
    function renderTime() {
      clearTimeout(tick)
      if (!ui.dialog.open || finished) return
      const left = Math.max(0, deadline - Date.now())
      const seconds = Math.min(duration, Math.ceil(left / 1000))
      const two = (v) => String(v).padStart(2, '0')
      ui.clock.textContent = two(Math.floor(seconds / 60)) + ':' + two(seconds % 60)
      ui.clock.dateTime = 'PT' + seconds + 'S'
      ui.ring.style.setProperty('--progress', (seconds / duration) * 100 + '%')
      if (seconds === 0) {
        finished = true
        webChat(ui.waAction, hello)
        ui.expire()
      } else tick = setTimeout(renderTime, left % 1000 || 1000)
    }
    ui.waAction.addEventListener('click', renderTime)
    ui.close.addEventListener('click', () => ui.dialog.close())
    ui.dialog.addEventListener('close', () => clearTimeout(tick))
    ui.dialog.addEventListener('click', (event) => {
      if (event.target === ui.dialog) ui.dialog.close()
    })
    function openOnce() {
      if (stopped || productForPage() !== id || hasSeen(key)) return
      if (
        document.hidden ||
        visible('dialog[open],[aria-modal="true"],.st-navhead nav.st-open') ||
        document.activeElement?.matches('input,textarea,select,[contenteditable=true]')
      ) {
        wake = setTimeout(requestOpen, 600)
        return
      }
      ui.dialog.showModal()
      markSeen(key)
      try {
        sessionStorage.removeItem(pending)
      } catch {}
      deadline = Date.now() + duration * 1000
      renderTime()
    }
    function requestOpen() {
      if (navigator.locks?.request)
        navigator.locks.request(key, openOnce).catch(() => {
          if (!stopped && !ui.dialog.open) openOnce()
        })
      else openOnce()
    }
    if (!hasSeen(key) && typeof ui.dialog.showModal === 'function') {
      let due = Date.now() + delay
      try {
        const stored = Number(sessionStorage.getItem(pending))
        if (stored > 0 && stored <= due) due = stored
        else sessionStorage.setItem(pending, String(due))
      } catch {}
      wake = setTimeout(requestOpen, Math.max(0, due - Date.now()))
    }
    function place() {
      floats.sync()
      const banner = visible('.mq-consent,aside[aria-label="خيارات قياس الزيارات"]')
      const rect = banner?.getBoundingClientRect()
      const shift = rect && rect.left < 90 && rect.bottom > innerHeight - 148 ? innerHeight - rect.top + 12 : 0
      const bottom = shift > 0 && shift < innerHeight - 165 ? shift + 'px' : ''
      if (ui.dock.style.bottom !== bottom) ui.dock.style.bottom = bottom
      ui.dock.hidden = !!(
        visible('dialog[open],[aria-modal="true"],nav.st-open') ||
        (innerWidth < 700 && document.activeElement?.matches('input,textarea,select'))
      )
    }
    document.addEventListener('visibilitychange', renderTime)
    window.addEventListener('pageshow', renderTime)
    place()
    return {
      place,
      destroy() {
        stopped = true
        clearTimeout(wake)
        clearTimeout(tick)
        document.removeEventListener('visibilitychange', renderTime)
        window.removeEventListener('pageshow', renderTime)
        if (ui.dialog.open) ui.dialog.close()
        floats.restore()
        host.remove()
      },
    }
  }
  function start() {
    if (page.hasAttribute('data-offer-ready')) return
    page.setAttribute('data-offer-ready', '1')
    let active, previous, frame
    function sync() {
      frame = 0
      const id = productForPage()
      const en = /^en/i.test(page.lang) || /^\/en(\/|$)/.test(location.pathname)
      const state = id + ':' + en
      if (state !== previous) {
        active?.destroy()
        active = id ? mount(id, en) : null
        previous = state
      } else active?.place()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    for (const name of ['pageshow', 'popstate', 'hashchange', 'focusin', 'focusout', 'resize', 'click']) {
      window.addEventListener(name, schedule, { passive: true })
    }
    const observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden', 'aria-modal'] })
    observer.observe(page, { attributes: true, attributeFilter: ['lang'] })
    sync()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()

  function offerUI(root, english, product, description, logo) {
    const styles = `
    :host {
      --ink: #14263f;
      --sea: #08797b;
      --deep: #0b4a55;
      --wa: #087d53;
      --type: var(--f-thm, var(--font-thmanyah, Thmanyah)), "Thmanyah Sans", Arial, sans-serif;
      --face: var(--f-thm-display, var(--font-thmanyah-display, "Thmanyah Display")), ThmanyahDisplay, var(--type);
      position: fixed; inset: auto auto 0 0; width: 0; height: 0;
      z-index: 2147483646; pointer-events: none;
      font: 400 16px/1.5 var(--type); letter-spacing: normal; color-scheme: light;
    }
    *, *::before, *::after { box-sizing: border-box }
    [hidden], dialog:not([open]) { display: none !important }
    h2, p { margin: 0 }
    button, a {
      font: inherit; color: inherit; cursor: pointer; text-decoration: none;
      touch-action: manipulation; -webkit-tap-highlight-color: transparent; outline-offset: 3px;
      transition: color .2s, background .2s, box-shadow .2s, transform .2s, border-color .2s;
    }
    button:focus-visible, a:focus-visible { outline: 3px solid #1bb1bd }
    button:active, a:active { transform: scale(.98) }
    svg {
      display: block; width: 20px; height: 20px; flex: none;
      fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
    }
    dialog {
      position: fixed; inset: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
      margin: auto; padding: 0; width: min(408px, calc(100% - 42px));
      max-width: calc(100% - 20px - env(safe-area-inset-left) - env(safe-area-inset-right));
      max-height: calc(100vh - 25px);
      max-height: calc(100dvh - 25px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
      border: 0; color: var(--ink); background: white; border-radius: 25px;
      overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; pointer-events: auto;
      box-shadow: 0 24px 70px #0a203739, 0 6px 14px #0a203712; text-align: center;
    }
    dialog::backdrop { background: #0c203d80; -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px); pointer-events: auto }
    button {
      position: absolute; inset: 8px auto auto 8px; width: 44px; height: 44px;
      display: grid; place-items: center; padding: 0; background: none; border: 0; border-radius: 50%; z-index: 3;
    }
    button::before { position: absolute; content: ""; inset: 5px; background: #1127420c; border-radius: 50%; transition: .2s }
    button:hover::before { background: #1127421d }
    button:focus-visible { outline: 2px solid currentColor; outline-offset: -6px }
    button svg { position: relative; width: 19px; height: 19px }
    .offer { background: radial-gradient(circle at 50% 43%, #ddf7ef 0%, #fff 70%); padding: 22px 27px 25px }
    .brand { display: flex; align-items: center; justify-content: center; gap: 10px; padding-inline: 30px; overflow-wrap: anywhere }
    .brand img { display: block; width: 50px; height: 37px; object-fit: contain; flex: none }
    h2 { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 10px; font: 700 34px/1.25 var(--face) }
    .amount { display: inline-flex; align-items: center; gap: 3px; color: var(--sea); font: 700 54px/1 var(--type); letter-spacing: -2px }
    .amount i { font: inherit; font-size: .55em; letter-spacing: -1px }
    .ring {
      position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
      width: 151px; height: 151px; margin: 10px auto; padding: 11px 12px;
      background: white; color: var(--deep); border-radius: 50%; box-shadow: 0 8px 24px #24847c12;
    }
    .ring::before {
      content: ""; position: absolute; inset: 0; border-radius: 50%;
      background: conic-gradient(from 0deg, #0b747c, #44c3ab var(--progress, 100%), #d5e9e7 var(--progress, 100%));
      -webkit-mask: radial-gradient(closest-side, transparent 89%, #000 90%);
      mask: radial-gradient(closest-side, transparent 89%, #000 90%);
    }
    .ring span { font-size: 13px; font-weight: 600 }
    time { font: 700 35px/1.2 var(--type); font-variant-numeric: tabular-nums; letter-spacing: 1px; min-width: 5ch }
    p { font-size: 17px; line-height: 1.62; font-weight: 600; max-width: 32ch; margin: auto; text-wrap: balance; overflow-wrap: anywhere }
    .actions { display: flex; justify-content: center; gap: 10px; margin-top: 16px }
    .actions a {
      display: flex; align-items: center; justify-content: center; min-width: 0; gap: 8px; min-height: 50px;
      padding-inline: 12px; border-radius: 13px; background: var(--ink); color: white;
      font: 700 16px/1.4 var(--type); flex: 1; white-space: nowrap;
    }
    .actions .wa { background: var(--wa); flex: 1.18 }
    .actions .wa svg { width: 24px; height: 24px }
    .actions a:hover { transform: translateY(-2px); filter: brightness(1.06) }
    .expired { padding: 38px 22px 24px; background: white }
    .expired h2 { font: 700 33px/1.5 var(--face); margin-block: 20px 5px }
    .expired p { color: #52647a; margin-bottom: 20px; font-size: 15px; font-weight: 400 }
    .dock {
      position: fixed; bottom: max(22px, env(safe-area-inset-bottom)); left: max(22px, env(safe-area-inset-left));
      display: flex; flex-direction: column; gap: 13px; filter: drop-shadow(0 5px 9px #062e362e);
    }
    .dock a {
      width: 53px; height: 53px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
      position: relative; background: var(--ink); color: white; pointer-events: auto;
    }
    .dock .wa { background: linear-gradient(145deg, #1aca78, #03985e) }
    .dock .tel svg { width: 25px; height: 25px; animation: ring 6s ease-in-out infinite }
    .dock .wa svg { width: 30px; height: 30px }
    .dock .wa::before {
      content: ""; position: absolute; inset: 0; border-radius: inherit; border: 2px solid #20d589;
      animation: pulse 3s ease-out infinite; pointer-events: none;
    }
    .dock span {
      position: absolute; left: calc(100% + 10px); white-space: nowrap; pointer-events: none; background: #122941;
      padding: 5px 12px; font-weight: 600; font-size: 14px; border-radius: 9px; opacity: 0; transform: translateX(-5px); transition: .18s;
    }
    .dock a:focus-visible span { opacity: 1 }
    .dock a:focus-visible { outline-color: #2e95ff }
    @media (hover:hover) {
      .dock a:hover { transform: translateY(-3px) }
      .dock a:hover span { opacity: 1; translate: 5px 0 }
    }
    @keyframes pulse { 0% { transform: scale(.94); opacity: .8 } 60%, 100% { transform: scale(1.43); opacity: 0 } }
    @keyframes ring { 0%, 9%, 100% { transform: rotate(0) } 2%, 6% { transform: rotate(12deg) } 4%, 8% { transform: rotate(-9deg) } }
    @media (max-width:639px) {
      .dock { left: max(16px, env(safe-area-inset-left)); bottom: max(18px, env(safe-area-inset-bottom)); gap: 10px }
      .dock a { width: 47px; height: 47px }
      .dock .wa svg { width: 27px; height: 27px }
      .dock .tel svg { width: 22px; height: 22px }
    }
    @media (max-width:619px) {
      dialog { width: min(380px, calc(100% - 30px)); border-radius: 22px }
      .offer { padding-inline: 18px; padding-bottom: 20px }
      .ring { width: 128px; height: 128px }
      p { font-size: 16px }
      .actions { gap: 8px }
      .actions a { font-size: 15px; padding-inline: 8px; min-height: 47px; gap: 6px }
    }
    @media (max-width:357px) {
      .offer { padding-inline: 13px }
      .brand { padding-inline: 40px; font-size: 14px }
      p { font-size: 15px }
      .actions a { font-size: 14px }
      .actions a svg, .actions .wa svg { width: 18px; height: 18px }
    }
    @media (max-width:300px) { .actions { flex-direction: column } }
    @media (prefers-reduced-motion:reduce) {
      *, *::before, *::after { animation: none !important; transition: none !important }
    }
  `

    const waIcon =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M20.49 3.51A11.82 11.82 0 0 0 12.07 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.66a11.88 11.88 0 0 0 5.69 1.45h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.23-6.16-3.48-8.38ZM12.07 21.78a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.75.98 1-3.65-.24-.38a9.86 9.86 0 0 1-1.51-5.24C2.17 6.45 6.61 2 12.07 2a9.9 9.9 0 0 1 0 19.78Zm5.42-7.4c-.29-.15-1.75-.87-2.02-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.78-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.61l.44-.52c.15-.17.2-.29.3-.49.1-.2.05-.38-.03-.52-.07-.15-.66-1.62-.91-2.21-.24-.58-.49-.5-.67-.51h-.57a1.1 1.1 0 0 0-.79.37c-.27.29-1.04 1.02-1.04 2.48s1.06 2.87 1.21 3.07c.15.2 2.09 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.11.57-.08 1.76-.72 2.01-1.41.25-.69.25-1.29.18-1.41-.08-.13-.28-.2-.58-.35Z"/></svg>'
    const phoneIcon =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3H4.7a2 2 0 0 0-2 2.3c.9 8.2 7.8 15.1 16 16a2 2 0 0 0 2.3-2v-2.5a1.8 1.8 0 0 0-1.35-1.75l-3.15-.8a2 2 0 0 0-1.8.5l-1.35 1.36a17 17 0 0 1-5.46-5.46L9.25 9.3a2 2 0 0 0 .5-1.8l-.8-3.15A1.8 1.8 0 0 0 7.2 3Z"/><path d="M14 3a8 8 0 0 1 7 7m-7-3a4 4 0 0 1 3 3"/></svg>'
    root.innerHTML = `
    <dialog aria-labelledby="product heading" aria-describedby="message">
      <button type="button" autofocus><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg></button>
      <div class="offer">
        <div class="brand"><img alt=""><strong id="product"></strong></div>
        <h2 id="heading" aria-live="polite"><bdi class="amount" dir="ltr">40<i>%</i></bdi></h2>
        <div class="ring">
          <span></span>
          <time role="timer" aria-live="off" dir="ltr"></time>
        </div>
        <p id="message"></p>
        <div class="actions">
          <a class="wa">${waIcon}<span></span></a>
          <a class="tel">${phoneIcon}<span></span></a>
        </div>
      </div>
    </dialog>
    <div class="dock" role="group">
      <a class="tel">${phoneIcon}<span></span></a>
      <a class="wa">${waIcon}<span></span></a>
    </div>
  `

    if ('adoptedStyleSheets' in root && typeof CSSStyleSheet.prototype.replaceSync === 'function') {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(styles)
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
    } else {
      const style = document.createElement('style')
      style.textContent = styles
      root.prepend(style)
    }

    const find = (selector) => root.querySelector(selector)
    const dialog = find('dialog'),
      close = find('button'),
      dock = find('.dock')
    const phone = find('.dock .tel'),
      whatsapp = find('.dock .wa')
    const callAction = find('.actions .tel'),
      waAction = find('.actions .wa')
    const clock = find('time'),
      ring = find('.ring'),
      heading = find('h2'),
      message = find('p')

    for (const section of [dialog, dock]) {
      section.dir = english ? 'ltr' : 'rtl'
      section.lang = english ? 'en' : 'ar'
      section.querySelector('.wa span').textContent = english ? 'WhatsApp' : 'واتساب'
    }
    find('img').src = logo
    find('#product').textContent = product
    if (english) heading.append('off')
    else heading.prepend('خصم')
    message.textContent = description
    find('.ring span').textContent = english ? 'Offer ends in' : 'ينتهي العرض خلال'
    close.setAttribute('aria-label', english ? 'Close offer' : 'إغلاق العرض')
    dock.setAttribute('aria-label', english ? 'Contact Mirqam' : 'التواصل مع مرقام')
    phone.setAttribute('aria-label', english ? 'Call Mirqam' : 'اتصل بمرقام')
    whatsapp.setAttribute('aria-label', english ? 'Message Mirqam on WhatsApp' : 'راسل مرقام على واتساب')
    phone.querySelector('span').textContent = english ? 'Call' : 'اتصال'
    callAction.querySelector('span').textContent = english ? 'Call us' : 'اتصل بنا'

    function expire() {
      ring.hidden = true
      find('.offer').classList.add('expired')
      heading.textContent = english ? 'Offer ended' : 'انتهى العرض'
      message.textContent = english ? 'Ask our team about current offers.' : 'تقدر تسأل فريق مرقام عن العروض المتاحة.'
    }

    return { dialog, close, phone, whatsapp, callAction, waAction, clock, ring, dock, expire }
  }
})()
