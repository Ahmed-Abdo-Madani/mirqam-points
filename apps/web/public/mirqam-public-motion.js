// Motion for the public Mirqam landing pages. Scrolling stays native on every device:
// a smooth-scroll library (Lenis) used to take over the mouse wheel on desktop here and made
// desktop scrolling lag and jump, so it was removed. Keep wheel and touch scrolling native.

(() => {
  if (!('IntersectionObserver' in window)) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const previews = new Map();

  function syncPlayback() {
    for (const [video, visible] of previews) {
      if (!visible || reduce.matches) video.pause();
      else if (!video.ended) void video.play().catch(() => {});
    }
  }

  const viewport = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (previews.has(entry.target)) previews.set(entry.target, entry.intersectionRatio >= 0.45);
    }
    syncPlayback();
  }, { threshold: 0.45 });

  function refresh() {
    for (const video of previews.keys()) {
      if (video.isConnected) continue;
      viewport.unobserve(video);
      video.pause();
      previews.delete(video);
    }
    for (const video of document.querySelectorAll('video[data-mirqam-motion]')) {
      if (previews.has(video)) continue;
      video.defaultMuted = true;
      video.muted = true;
      previews.set(video, false);
      viewport.observe(video);
    }
  }

  reduce.addEventListener('change', syncPlayback);
  new MutationObserver(refresh).observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
  refresh();
})();

// Scroll entrances for the public Mirqam landing pages.
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');
  const selector = 'section h2, section h2 + p, section article, section figure, .feature-card, .benefit-card, .step-card, [data-product-device], [data-launch-device]';
  const processed = new WeakSet();
  const entrances = new Map();
  const devices = new Map();
  const visibleDevices = new Set();
  let scanFrame = 0;
  let driftFrame = 0;

  function release(element) {
    const animation = entrances.get(element);
    if (!animation) return;
    entries.unobserve(element);
    animation.cancel();
    entrances.delete(element);
  }

  const entries = new IntersectionObserver(changes => {
    for (const entry of changes) {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.08) continue;
      const animation = entrances.get(entry.target);
      if (!animation) continue;
      entries.unobserve(entry.target);
      entry.target.dataset.mirqamReveal = 'entered';
      animation.play();
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  function drawDrift() {
    driftFrame = 0;
    if (reducedMotion.matches || mobile.matches) return;
    const middle = window.innerHeight / 2;
    for (const video of visibleDevices) {
      const stage = video.closest('figure, [data-launch-device], .aqar-device') || video.parentElement;
      if (!stage) continue;
      const bounds = stage.getBoundingClientRect();
      const center = bounds.top + bounds.height / 2;
      const offset = Math.round(Math.max(-14, Math.min(18, (center - middle) * 0.035)));
      video.style.translate = '0 ' + offset + 'px';
    }
  }

  function scheduleDrift() {
    if (visibleDevices.size && !driftFrame) driftFrame = requestAnimationFrame(drawDrift);
  }

  const mediaObserver = new IntersectionObserver(changes => {
    for (const { target, isIntersecting } of changes) {
      if (isIntersecting) visibleDevices.add(target);
      else {
        visibleDevices.delete(target);
        target.style.translate = devices.get(target) || '';
      }
    }
    scheduleDrift();
  });

  function scan() {
    scanFrame = 0;
    const marker = document.querySelector('[data-mirqam-landing], .aqar-device-scene, .driver-public-home');
    const area = marker?.closest('main') || marker;
    for (const [element] of entrances) {
      if (!area?.contains(element) || reducedMotion.matches) release(element);
    }
    for (const [video, translate] of devices) {
      if (!area?.contains(video) || reducedMotion.matches || mobile.matches) {
        mediaObserver.unobserve(video);
        visibleDevices.delete(video);
        devices.delete(video);
        video.style.translate = translate;
      }
    }
    if (!area || reducedMotion.matches) return;

    const groupOrder = new Map();
    for (const element of area.querySelectorAll(selector)) {
      if (processed.has(element) || element.parentElement?.closest('section article, section figure, [data-launch-device], [data-product-device]')) continue;
      if (element.closest('dialog, [role="dialog"], form, [hidden], [aria-hidden="true"]')) continue;
      const box = element.getBoundingClientRect();
      if (!box.height || !box.width) continue;
      processed.add(element);
      if (box.top < window.innerHeight * 0.92) continue;

      const heading = element.matches('h2, h2 + p');
      const group = heading ? element.closest('section') : element.parentElement;
      const order = groupOrder.get(group) || 0;
      groupOrder.set(group, order + 1);
      const isDevice = element.matches('figure, [data-product-device], [data-launch-device]') && element.querySelector('video');
      const surrounding = isDevice ? element.parentElement.getBoundingClientRect() : null;
      const side = surrounding && Math.abs(box.left + box.width / 2 - (surrounding.left + surrounding.width / 2)) > 30;
      const x = side && !mobile.matches ? (box.left < surrounding.left + surrounding.width / 2 - box.width / 2 ? -36 : 36) : 0;
      const y = mobile.matches ? 28 : x ? 14 : 48;
      const animation = element.animate([
        { opacity: 0, translate: x + 'px ' + y + 'px' },
        { opacity: 1, translate: '0px 0px' },
      ], {
        duration: 1000,
        delay: Math.min(order, 3) * 90,
        easing: 'cubic-bezier(.2,.7,.2,1)',
        fill: 'both',
      });
      animation.pause();
      animation.currentTime = 0;
      animation.onfinish = () => release(element);
      entrances.set(element, animation);
      element.dataset.mirqamReveal = 'ready';
      entries.observe(element);
    }

    if (!mobile.matches) {
      for (const video of area.querySelectorAll('video[data-mirqam-motion], video[poster*="beveled-aqar"], video[poster*="kitchen-alpha"]')) {
        if (devices.has(video)) continue;
        devices.set(video, video.style.translate);
        mediaObserver.observe(video);
      }
    }
  }

  function scheduleScan() {
    if (!scanFrame) scanFrame = requestAnimationFrame(scan);
  }

  document.addEventListener('focusin', event => {
    for (const [element] of entrances) {
      if (element.contains(event.target)) {
        element.dataset.mirqamReveal = 'entered';
        release(element);
      }
    }
  });
  new MutationObserver(scheduleScan).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'aria-hidden', 'data-view'],
  });
  window.addEventListener('scroll', scheduleDrift, { passive: true });
  window.addEventListener('resize', scheduleScan, { passive: true });
  reducedMotion.addEventListener('change', scan);
  mobile.addEventListener('change', scan);
  scan();
})();

// Compact hero and section navigation for the public loyalty landing page.
(() => {
  if (location.pathname !== '/') return;
  const { hero: heroSelector, links, compact } = {"hero":"section.mq-public-hero","links":[[":scope > section:nth-of-type(2)","النقاط والأختام","Points and stamps","loyalty-benefits"],["#pager","البيجر","Pager"]]};
  const styles = "\n[data-mq-landing-layout] [data-mq-landing-hero] h1 { text-wrap: balance; }\n[data-mq-landing-layout] [data-mq-landing-copy] > p { max-inline-size: 52ch; text-wrap: pretty; }\n[data-mq-landing-layout] [data-mq-landing-panel] { scroll-margin-top: 108px; }\n[data-mq-landing-layout] [data-mq-landing-panel] h2 { text-wrap: balance; }\n[data-mq-landing-layout] [data-mq-landing-jump] {\n  width: min(calc(100% - 32px), 1160px);\n  margin: 8px auto clamp(12px, 3vw, 34px);\n  display: flex;\n  flex-wrap: wrap;\n  align-items: stretch;\n  gap: 2px;\n  padding: 5px;\n  border-block: 1px solid color-mix(in srgb, currentColor 17%, transparent);\n}\n[data-mq-landing-layout] [data-mq-landing-jump] a {\n  flex: 1 1 auto;\n  align-content: center;\n  min-height: 46px;\n  padding: 7px 10px;\n  border-radius: 8px;\n  color: inherit;\n  font-size: .95rem;\n  font-weight: 700;\n  line-height: 1.35;\n  text-align: center;\n  text-decoration: none;\n}\n[data-mq-landing-layout] [data-mq-landing-jump] a:is(:hover,:focus-visible) {\n  background: color-mix(in srgb, currentColor 8%, transparent);\n  text-decoration: underline;\n  text-underline-offset: .25em;\n}\n[data-mq-landing-compact] [data-mq-landing-hero] {\n  min-block-size: 0;\n  padding-block: clamp(32px, 6vw, 84px);\n}\n@media (max-width: 680px) {\n  [data-mq-landing-layout] [data-mq-landing-hero] h1 {\n    font-size: clamp(29px, 8vw, 43px);\n    line-height: 1.24;\n  }\n  [data-mq-landing-layout] [data-mq-landing-copy] > p:not(.fine):not(.eyebrow) { line-height: 1.68; }\n  [data-mq-landing-layout] [data-mq-landing-actions] {\n    display: grid;\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 8px;\n  }\n  [data-mq-landing-layout] [data-mq-landing-actions] > a {\n    min-width: 0;\n    min-height: 46px;\n    width: 100%;\n    padding-inline: 6px;\n    justify-content: center;\n    text-align: center;\n    font-size: .9rem;\n    line-height: 1.24;\n  }\n  [data-mq-landing-layout] [data-mq-landing-jump] a { font-size: .86rem; padding-inline: 5px; }\n}\n@media (max-width: 370px) {\n  [data-mq-landing-layout] [data-mq-landing-jump] a { flex-basis: 46%; }\n}\n";
  let frame = 0;

  function enhanceLanding() {
    frame = 0;
    const hero = document.querySelector(heroSelector);
    const heading = hero?.querySelector('h1');
    const area = hero?.closest('main, [data-mirqam-landing]') || hero?.parentElement;
    if (!heading || !area || area.querySelector('[data-mq-landing-jump]')) return;
    const english = document.documentElement.lang.toLowerCase().startsWith('en');
    const linksInPage = links.flatMap(([selector, ar, en, id]) => {
      const target = area.querySelector(selector);
      if (!target || (!target.id && !id)) return [];
      return [[target, ar, en, id]];
    });
    if (linksInPage.length < 2) return;

    if (!document.getElementById('mirqam-landing-layout-style')) {
      const style = document.createElement('style');
      style.id = 'mirqam-landing-layout-style';
      style.textContent = styles;
      document.head.append(style);
    }
    area.setAttribute('data-mq-landing-layout', '');
    if (compact) area.setAttribute('data-mq-landing-compact', '');
    hero.setAttribute('data-mq-landing-hero', '');
    heading.parentElement.setAttribute('data-mq-landing-copy', '');
    const firstAction = Array.from(heading.parentElement.querySelectorAll('a')).find(link => link.textContent.trim());
    const actions = firstAction?.parentElement;
    if (actions?.children.length === 2 && Array.from(actions.children).every(child => child.matches('a'))) {
      actions.setAttribute('data-mq-landing-actions', '');
    }

    const nav = document.createElement('nav');
    nav.setAttribute('data-mq-landing-jump', '');
    nav.setAttribute('aria-label', english ? 'On this page' : 'أقسام الصفحة');
    for (const [target, ar, en, id] of linksInPage) {
      if (!target.id) target.id = id;
      target.setAttribute('data-mq-landing-panel', '');
      const link = document.createElement('a');
      link.href = '#' + target.id;
      link.textContent = english ? en : ar;
      nav.append(link);
    }
    hero.after(nav);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(enhanceLanding);
  }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  enhanceLanding();
})();
