# Production-like test environment: Mirqam Loyalty · بيئة اختبار مرقام ولاء

Runs the real server and the built console on a real PostgreSQL, then uses them the way a shop does: the owner, the manager, the cashier at the counter, and the customer who joins from a poster or opens a gift card. All data is made up, and every connection outside this machine is refused.

```bash
npm ci && npm run build && cd e2e && npm ci
npx playwright install chromium   # once
npm run stack                     # http://loyalty.localhost:4760
npm run journeys                  # in another terminal
npm run report                    # writes REPORT.md
```

`npm run stack:reset` starts with an empty database; `npm run stack:down` stops the environment.

Paying for a subscription is not covered by this folder: without a billing service the paywall and the trial are tested, the payment is not.

A journey marked `known('…')` proves a defect that is already reported. It fails once the defect is fixed: remove the line then.

Not proven here: adding the card to a real Apple or Google Wallet (passes are signed with test certificates), push messages, real cards, and the phone apps.
