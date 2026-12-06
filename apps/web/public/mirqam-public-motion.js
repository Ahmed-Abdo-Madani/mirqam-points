!function(t,i){"object"==typeof exports&&"undefined"!=typeof module?module.exports=i():"function"==typeof define&&define.amd?define(i):(t="undefined"!=typeof globalThis?globalThis:t||self).Lenis=i()}(this,(function(){"use strict";function clamp(t,i,e){return Math.max(t,Math.min(i,e))}class Animate{constructor(){this.isRunning=!1,this.value=0,this.from=0,this.to=0,this.currentTime=0}advance(t){var i;if(!this.isRunning)return;let e=!1;if(this.duration&&this.easing){this.currentTime+=t;const i=clamp(0,this.currentTime/this.duration,1);e=i>=1;const s=e?1:this.easing(i);this.value=this.from+(this.to-this.from)*s}else this.lerp?(this.value=function damp(t,i,e,s){return function lerp(t,i,e){return(1-e)*t+e*i}(t,i,1-Math.exp(-e*s))}(this.value,this.to,60*this.lerp,t),Math.round(this.value)===this.to&&(this.value=this.to,e=!0)):(this.value=this.to,e=!0);e&&this.stop(),null===(i=this.onUpdate)||void 0===i||i.call(this,this.value,e)}stop(){this.isRunning=!1}fromTo(t,i,{lerp:e,duration:s,easing:o,onStart:n,onUpdate:l}){this.from=this.value=t,this.to=i,this.lerp=e,this.duration=s,this.easing=o,this.currentTime=0,this.isRunning=!0,null==n||n(),this.onUpdate=l}}class Dimensions{constructor(t,i,{autoResize:e=!0,debounce:s=250}={}){this.wrapper=t,this.content=i,this.width=0,this.height=0,this.scrollHeight=0,this.scrollWidth=0,this.resize=()=>{this.onWrapperResize(),this.onContentResize()},this.onWrapperResize=()=>{this.wrapper instanceof Window?(this.width=window.innerWidth,this.height=window.innerHeight):(this.width=this.wrapper.clientWidth,this.height=this.wrapper.clientHeight)},this.onContentResize=()=>{this.wrapper instanceof Window?(this.scrollHeight=this.content.scrollHeight,this.scrollWidth=this.content.scrollWidth):(this.scrollHeight=this.wrapper.scrollHeight,this.scrollWidth=this.wrapper.scrollWidth)},e&&(this.debouncedResize=function debounce(t,i){let e;return function(...s){let o=this;clearTimeout(e),e=setTimeout((()=>{e=void 0,t.apply(o,s)}),i)}}(this.resize,s),this.wrapper instanceof Window?window.addEventListener("resize",this.debouncedResize,!1):(this.wrapperResizeObserver=new ResizeObserver(this.debouncedResize),this.wrapperResizeObserver.observe(this.wrapper)),this.contentResizeObserver=new ResizeObserver(this.debouncedResize),this.contentResizeObserver.observe(this.content)),this.resize()}destroy(){var t,i;null===(t=this.wrapperResizeObserver)||void 0===t||t.disconnect(),null===(i=this.contentResizeObserver)||void 0===i||i.disconnect(),this.wrapper===window&&this.debouncedResize&&window.removeEventListener("resize",this.debouncedResize,!1)}get limit(){return{x:this.scrollWidth-this.width,y:this.scrollHeight-this.height}}}class Emitter{constructor(){this.events={}}emit(t,...i){var e;let s=this.events[t]||[];for(let t=0,o=s.length;t<o;t++)null===(e=s[t])||void 0===e||e.call(s,...i)}on(t,i){var e;return(null===(e=this.events[t])||void 0===e?void 0:e.push(i))||(this.events[t]=[i]),()=>{var e;this.events[t]=null===(e=this.events[t])||void 0===e?void 0:e.filter((t=>i!==t))}}off(t,i){var e;this.events[t]=null===(e=this.events[t])||void 0===e?void 0:e.filter((t=>i!==t))}destroy(){this.events={}}}const t=100/6,i={passive:!1};class VirtualScroll{constructor(e,s={wheelMultiplier:1,touchMultiplier:1}){this.element=e,this.options=s,this.touchStart={x:0,y:0},this.lastDelta={x:0,y:0},this.window={width:0,height:0},this.emitter=new Emitter,this.onTouchStart=t=>{const{clientX:i,clientY:e}=t.targetTouches?t.targetTouches[0]:t;this.touchStart.x=i,this.touchStart.y=e,this.lastDelta={x:0,y:0},this.emitter.emit("scroll",{deltaX:0,deltaY:0,event:t})},this.onTouchMove=t=>{const{clientX:i,clientY:e}=t.targetTouches?t.targetTouches[0]:t,s=-(i-this.touchStart.x)*this.options.touchMultiplier,o=-(e-this.touchStart.y)*this.options.touchMultiplier;this.touchStart.x=i,this.touchStart.y=e,this.lastDelta={x:s,y:o},this.emitter.emit("scroll",{deltaX:s,deltaY:o,event:t})},this.onTouchEnd=t=>{this.emitter.emit("scroll",{deltaX:this.lastDelta.x,deltaY:this.lastDelta.y,event:t})},this.onWheel=i=>{let{deltaX:e,deltaY:s,deltaMode:o}=i;e*=1===o?t:2===o?this.window.width:1,s*=1===o?t:2===o?this.window.height:1,e*=this.options.wheelMultiplier,s*=this.options.wheelMultiplier,this.emitter.emit("scroll",{deltaX:e,deltaY:s,event:i})},this.onWindowResize=()=>{this.window={width:window.innerWidth,height:window.innerHeight}},window.addEventListener("resize",this.onWindowResize,!1),this.onWindowResize(),this.element.addEventListener("wheel",this.onWheel,i),this.element.addEventListener("touchstart",this.onTouchStart,i),this.element.addEventListener("touchmove",this.onTouchMove,i),this.element.addEventListener("touchend",this.onTouchEnd,i)}on(t,i){return this.emitter.on(t,i)}destroy(){this.emitter.destroy(),window.removeEventListener("resize",this.onWindowResize,!1),this.element.removeEventListener("wheel",this.onWheel,i),this.element.removeEventListener("touchstart",this.onTouchStart,i),this.element.removeEventListener("touchmove",this.onTouchMove,i),this.element.removeEventListener("touchend",this.onTouchEnd,i)}}return class Lenis{constructor({wrapper:t=window,content:i=document.documentElement,eventsTarget:e=t,smoothWheel:s=!0,syncTouch:o=!1,syncTouchLerp:n=.075,touchInertiaMultiplier:l=35,duration:r,easing:h=(t=>Math.min(1,1.001-Math.pow(2,-10*t))),lerp:a=.1,infinite:c=!1,orientation:u="vertical",gestureOrientation:d="vertical",touchMultiplier:p=1,wheelMultiplier:m=1,autoResize:v=!0,prevent:g,virtualScroll:S,__experimental__naiveDimensions:w=!1}={}){this._isScrolling=!1,this._isStopped=!1,this._isLocked=!1,this._preventNextNativeScrollEvent=!1,this._resetVelocityTimeout=null,this.time=0,this.userData={},this.lastVelocity=0,this.velocity=0,this.direction=0,this.animate=new Animate,this.emitter=new Emitter,this.onPointerDown=t=>{1===t.button&&this.reset()},this.onVirtualScroll=t=>{if("function"==typeof this.options.virtualScroll&&!1===this.options.virtualScroll(t))return;const{deltaX:i,deltaY:e,event:s}=t;if(this.emitter.emit("virtual-scroll",{deltaX:i,deltaY:e,event:s}),s.ctrlKey)return;const o=s.type.includes("touch"),n=s.type.includes("wheel");this.isTouching="touchstart"===s.type||"touchmove"===s.type;if(this.options.syncTouch&&o&&"touchstart"===s.type&&!this.isStopped&&!this.isLocked)return void this.reset();const l=0===i&&0===e,r="vertical"===this.options.gestureOrientation&&0===e||"horizontal"===this.options.gestureOrientation&&0===i;if(l||r)return;let h=s.composedPath();h=h.slice(0,h.indexOf(this.rootElement));const a=this.options.prevent;if(h.find((t=>{var i,e,s,l,r;return t instanceof HTMLElement&&("function"==typeof a&&(null==a?void 0:a(t))||(null===(i=t.hasAttribute)||void 0===i?void 0:i.call(t,"data-lenis-prevent"))||o&&(null===(e=t.hasAttribute)||void 0===e?void 0:e.call(t,"data-lenis-prevent-touch"))||n&&(null===(s=t.hasAttribute)||void 0===s?void 0:s.call(t,"data-lenis-prevent-wheel"))||(null===(l=t.classList)||void 0===l?void 0:l.contains("lenis"))&&!(null===(r=t.classList)||void 0===r?void 0:r.contains("lenis-stopped")))})))return;if(this.isStopped||this.isLocked)return void s.preventDefault();if(!(this.options.syncTouch&&o||this.options.smoothWheel&&n))return this.isScrolling="native",void this.animate.stop();s.preventDefault();let c=e;"both"===this.options.gestureOrientation?c=Math.abs(e)>Math.abs(i)?e:i:"horizontal"===this.options.gestureOrientation&&(c=i);const u=o&&this.options.syncTouch,d=o&&"touchend"===s.type&&Math.abs(c)>5;d&&(c=this.velocity*this.options.touchInertiaMultiplier),this.scrollTo(this.targetScroll+c,Object.assign({programmatic:!1},u?{lerp:d?this.options.syncTouchLerp:1}:{lerp:this.options.lerp,duration:this.options.duration,easing:this.options.easing}))},this.onNativeScroll=()=>{if(null!==this._resetVelocityTimeout&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this._preventNextNativeScrollEvent)this._preventNextNativeScrollEvent=!1;else if(!1===this.isScrolling||"native"===this.isScrolling){const t=this.animatedScroll;this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity,this.velocity=this.animatedScroll-t,this.direction=Math.sign(this.animatedScroll-t),this.isScrolling="native",this.emit(),0!==this.velocity&&(this._resetVelocityTimeout=setTimeout((()=>{this.lastVelocity=this.velocity,this.velocity=0,this.isScrolling=!1,this.emit()}),400))}},window.lenisVersion="1.1.13",t&&t!==document.documentElement&&t!==document.body||(t=window),this.options={wrapper:t,content:i,eventsTarget:e,smoothWheel:s,syncTouch:o,syncTouchLerp:n,touchInertiaMultiplier:l,duration:r,easing:h,lerp:a,infinite:c,gestureOrientation:d,orientation:u,touchMultiplier:p,wheelMultiplier:m,autoResize:v,prevent:g,virtualScroll:S,__experimental__naiveDimensions:w},this.dimensions=new Dimensions(t,i,{autoResize:v}),this.updateClassName(),this.targetScroll=this.animatedScroll=this.actualScroll,this.options.wrapper.addEventListener("scroll",this.onNativeScroll,!1),this.options.wrapper.addEventListener("pointerdown",this.onPointerDown,!1),this.virtualScroll=new VirtualScroll(e,{touchMultiplier:p,wheelMultiplier:m}),this.virtualScroll.on("scroll",this.onVirtualScroll)}destroy(){this.emitter.destroy(),this.options.wrapper.removeEventListener("scroll",this.onNativeScroll,!1),this.options.wrapper.removeEventListener("pointerdown",this.onPointerDown,!1),this.virtualScroll.destroy(),this.dimensions.destroy(),this.cleanUpClassName()}on(t,i){return this.emitter.on(t,i)}off(t,i){return this.emitter.off(t,i)}setScroll(t){this.isHorizontal?this.rootElement.scrollLeft=t:this.rootElement.scrollTop=t}resize(){this.dimensions.resize(),this.animatedScroll=this.targetScroll=this.actualScroll,this.emit()}emit(){this.emitter.emit("scroll",this)}reset(){this.isLocked=!1,this.isScrolling=!1,this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity=0,this.animate.stop()}start(){this.isStopped&&(this.isStopped=!1,this.reset())}stop(){this.isStopped||(this.isStopped=!0,this.animate.stop(),this.reset())}raf(t){const i=t-(this.time||t);this.time=t,this.animate.advance(.001*i)}scrollTo(t,{offset:i=0,immediate:e=!1,lock:s=!1,duration:o=this.options.duration,easing:n=this.options.easing,lerp:l=this.options.lerp,onStart:r,onComplete:h,force:a=!1,programmatic:c=!0,userData:u}={}){if(!this.isStopped&&!this.isLocked||a){if("string"==typeof t&&["top","left","start"].includes(t))t=0;else if("string"==typeof t&&["bottom","right","end"].includes(t))t=this.limit;else{let e;if("string"==typeof t?e=document.querySelector(t):t instanceof HTMLElement&&(null==t?void 0:t.nodeType)&&(e=t),e){if(this.options.wrapper!==window){const t=this.rootElement.getBoundingClientRect();i-=this.isHorizontal?t.left:t.top}const s=e.getBoundingClientRect();t=(this.isHorizontal?s.left:s.top)+this.animatedScroll}}if("number"==typeof t){if(t+=i,t=Math.round(t),this.options.infinite?c&&(this.targetScroll=this.animatedScroll=this.scroll):t=clamp(0,t,this.limit),t===this.targetScroll)return null==r||r(this),void(null==h||h(this));if(this.userData=null!=u?u:{},e)return this.animatedScroll=this.targetScroll=t,this.setScroll(this.scroll),this.reset(),this.preventNextNativeScrollEvent(),this.emit(),null==h||h(this),void(this.userData={});c||(this.targetScroll=t),this.animate.fromTo(this.animatedScroll,t,{duration:o,easing:n,lerp:l,onStart:()=>{s&&(this.isLocked=!0),this.isScrolling="smooth",null==r||r(this)},onUpdate:(t,i)=>{this.isScrolling="smooth",this.lastVelocity=this.velocity,this.velocity=t-this.animatedScroll,this.direction=Math.sign(this.velocity),this.animatedScroll=t,this.setScroll(this.scroll),c&&(this.targetScroll=t),i||this.emit(),i&&(this.reset(),this.emit(),null==h||h(this),this.userData={},this.preventNextNativeScrollEvent())}})}}}preventNextNativeScrollEvent(){this._preventNextNativeScrollEvent=!0,requestAnimationFrame((()=>{this._preventNextNativeScrollEvent=!1}))}get rootElement(){return this.options.wrapper===window?document.documentElement:this.options.wrapper}get limit(){return this.options.__experimental__naiveDimensions?this.isHorizontal?this.rootElement.scrollWidth-this.rootElement.clientWidth:this.rootElement.scrollHeight-this.rootElement.clientHeight:this.dimensions.limit[this.isHorizontal?"x":"y"]}get isHorizontal(){return"horizontal"===this.options.orientation}get actualScroll(){return this.isHorizontal?this.rootElement.scrollLeft:this.rootElement.scrollTop}get scroll(){return this.options.infinite?function modulo(t,i){return(t%i+i)%i}(this.animatedScroll,this.limit):this.animatedScroll}get progress(){return 0===this.limit?1:this.scroll/this.limit}get isScrolling(){return this._isScrolling}set isScrolling(t){this._isScrolling!==t&&(this._isScrolling=t,this.updateClassName())}get isStopped(){return this._isStopped}set isStopped(t){this._isStopped!==t&&(this._isStopped=t,this.updateClassName())}get isLocked(){return this._isLocked}set isLocked(t){this._isLocked!==t&&(this._isLocked=t,this.updateClassName())}get isSmooth(){return"smooth"===this.isScrolling}get className(){let t="lenis";return this.isStopped&&(t+=" lenis-stopped"),this.isLocked&&(t+=" lenis-locked"),this.isScrolling&&(t+=" lenis-scrolling"),"smooth"===this.isScrolling&&(t+=" lenis-smooth"),t}updateClassName(){this.cleanUpClassName(),this.rootElement.className=`${this.rootElement.className} ${this.className}`.trim()}cleanUpClassName(){this.rootElement.className=this.rootElement.className.replace(/lenis(-\w+)?/g,"").trim()}}}));

/*
The MIT License

Copyright (c) 2024 darkroom.engineering

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.*/

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = window.matchMedia('(pointer: fine) and (hover: hover)');
  let scroll;
  let frame;

  function syncScroll() {
    const landing = document.querySelector('[data-mirqam-landing], .aqar-device-scene');
    const active = landing && pointer.matches && !reduce.matches;
    if (!active && scroll) {
      cancelAnimationFrame(frame);
      scroll.destroy();
      scroll = undefined;
    }
    if (!active || scroll || typeof window.Lenis !== 'function') return;

    scroll = new window.Lenis({
      lerp: 0.09,
      smoothWheel: true,
      syncTouch: false,
      prevent: node => node instanceof Element &&
        Boolean(node.closest('dialog, [role="dialog"], textarea, [data-lenis-prevent]')),
    });
    function tick(time) {
      scroll.raf(time);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  reduce.addEventListener('change', syncScroll);
  pointer.addEventListener('change', syncScroll);
  const root = document.getElementById('root') || document.body;
  new MutationObserver(syncScroll).observe(root, { childList: true, subtree: true });
  syncScroll();
})();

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
