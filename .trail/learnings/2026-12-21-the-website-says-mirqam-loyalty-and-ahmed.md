---
title: The website says Mirqam Loyalty and only the phone app says Mirqam Points
author: Ahmed-Abdo-Madani
date: 2026-12-21
branch: fix/journey-findings
cost: { minutes: 29, tokens: 337348 }
id: l-5dd43a29
scope: repo
status: active
src: agent
touches:
  - apps/web/src/pages/app/Staff.jsx
  - apps/api/src/billing-emails.js
  - apps/web/index.html
  - apps/web/src/components/AppShell.jsx
  - apps/web/src/i18n/ar.js
  - apps/web/src/i18n/en.js
  - apps/web/src/pages/HqAdmin.jsx
  - apps/web/src/pages/app/Preferences.jsx
  - apps/web/src/pages/public/PublicCardShell.jsx
  - apps/web/src/studio.css
---

## Decided
- The website, its sign-in page, notices and billing emails use «مرقام ولاء» / Mirqam Loyalty. «مرقام نقاط» / Mirqam Points is the name in the app stores and stays only inside the phone app and on pages about the app.
- The last phone tab opens a short page called Preferences, not Settings, because the full Settings page has the same name otherwise and people opened the wrong one.

## Watch out
- On the console screens the workspace style sheet resets anything marked as growing to a zero starting width, so a row that should wrap on a phone does not. Give the element its own flex value.

In the code: site.name and brand.name in apps/web/src/i18n, `.st-app .grow` in apps/web/src/studio.css, apps/web/src/pages/app/Staff.jsx.
