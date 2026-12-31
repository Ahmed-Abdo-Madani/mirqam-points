---
title: Google sign-up asks for the mobile on one extra page before the account is opened
author: Ahmed-Abdo-Madani
date: 2026-12-31
branch: feat/google-signup-details
cost: { minutes: 7, tokens: 6170 }
id: l-87431ad4
scope: repo
status: active
src: agent
---

## Decided
- Google gives a name and an email, never a usable phone number. So a new visitor gets one short «one step left» page for the mobile before any account is created; people who already have an account go straight in.
- The same sign-in module runs in Mohasbi, Bot, Loyalty and Aqar. Change it in all four.
- Inside Instagram, Snapchat or TikTok the Google button opens the phone's own browser, because Google refuses sign-in inside another app. Our own app shells get no Google button.

## Tried and ruled out
- Asking Google for the phone: a separate permission that needs Google's review and only helps people who saved a phone there.

## Watch out
- Keep the referrer rule on these pages at same-origin. With no-referrer, browsers post the form with «Origin: null» and the server refuses it. Server tests that set the Origin header themselves do not catch this; a real browser does.

In the code: social-auth.cjs (detailsPage, embeddedBrowser, headers), the resolver returns {needsDetails:true}.
