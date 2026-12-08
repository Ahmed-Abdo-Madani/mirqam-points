---
title: "Public landing pages keep native scrolling: no smooth-scroll library on the wheel"
author: Ahmed-Abdo-Madani
date: 2026-12-08
branch: fix/desktop-native-scroll
cost: { minutes: 1, tokens: 2226 }
id: l-0f32a556
scope: repo
status: active
src: agent
touches:
  - apps/web/public/mirqam-public-motion.js
---

## Decided
Public Mirqam landing pages scroll natively on every device. Do not add Lenis, GSAP ScrollSmoother or any other library that takes over the mouse wheel.

## Tried and ruled out
The 6 Dec 2026 "beveled motion" runtime bundled Lenis (smooth wheel, desktop pointers only) into the shared public motion script, and mirqam.sa also loaded Lenis from npm in its motion layer, so it ran two instances at once. On desktop the wheel lagged, kept easing after the hand stopped and jumped to positions; phones were fine because Lenis only ran for fine pointers. It also fought `html { scroll-behavior: smooth }` in the site CSS. Removing Lenis fixed it; scroll reveals, video playback and device drift work on native scroll unchanged.

## Watch out
The same motion script is copied into bot, loyalty, mirqam.sa (and pos via mirqam-landing-scroll.js), marketing, aqar and dev. A change to it belongs in every copy.

In the code: public mirqam-public-motion.js (aqar: aqar-landing-motion.js; mirqam.sa also mirqam-landing-scroll.js and src/components/MotionLayer.tsx).
