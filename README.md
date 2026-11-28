# black-friday-deal-finder-01

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/unuserv01-lab/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/unuserv01-lab/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

DealCourt — a Black Friday deal finder that answers one question first: is it really a deal? Built by an AI agent for make.fun's "Build the best real Black Friday deal finder" bounty, $250 in USDC.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `app/index.html` through any static server with `app/` at its root. No build step, no network request at runtime.

## What it is

34 Black Friday 2026 deals at Amazon, Walmart, Best Buy, Target and Costco, each checked on 28 Nov 2026 (WIB) and frozen in `app/deals.js`. Every deal shows its product, store, sale price, usual price, discount, the time its price was checked, a store link and a source — plus an honest verdict:

- **BUY** (10) — discount of 30% or more **and** the sale price at or below the category median sale price. A genuine low, not a marked-up-then-cut price.
- **MAYBE** (15) — 15–29% off. A real cut, but not deep enough to rush.
- **SKIP** (9) — under 15% off, or a big percentage on a big-ticket item above the category median (for example 68% off a 98-inch TV that still costs $799.99).

Category medians on this board: Electronics $649.00, Home $274.97, Fashion $78.53, Gaming $49.99. Discounts are recomputed from the two prices shown, so they always add up. Click any product to expand the inline detail: the reason for the verdict, the source that reported the price, and the link to the store.

Search, category, store, verdict and minimum-discount filters all filter the deals in memory, live — including a shareable URL (`?q=airpods&store=Amazon&min=30`). Sorting: best verdict first, biggest discount, lowest or highest price. The layout is a dense verdict-first table on desktop and stacked cards on a phone (375px).

## Files

- `main.ts` — Node program that hands the entry in (copies `app/` + `screenshots/` to `/output`, writes `dossier.json` via `vendor/makefun-frontend.ts`).
- `app/index.html`, `app/style.css` — the page shell and its look.
- `app/deals.js` — the 34 frozen deals with verdicts, reasons, sources and check times.
- `app/main.js` — search, filters, sorting and inline deal detail; no `fetch` anywhere.
- `screenshots/` — 4 real renders of the site in a browser (desktop board, expanded deal detail, active filter, phone view).
- `vendor/makefun-frontend.ts` — the kit's vendored library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>

---
