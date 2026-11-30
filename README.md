# Trade Journal

A personal trading discipline app: position sizing, a trade journal, and a pre-trade checklist that gates saving a trade.

## Stack

- React + TypeScript + Vite, Tailwind v4
- IndexedDB (via `idb`) for local storage — everything lives in your browser, no account or backend needed
- Installable as a home-screen app (web manifest, no offline service worker yet)

## Setup

```
npm install
npm run dev
```

## What's built (Phase 1)

- **Calculator**: account size, risk %, entry, stop → position size, dollar risk, and a 1:2 (configurable) take-profit target. Works for longs and shorts.
- **New trade**: the same sizing calculator, plus a "why I took it" note. The **Save** button is disabled until the pre-trade checklist is satisfied — trend checked, stop set at a real invalidation point, no news/earnings coming up, and risk ≤ 1% of account (this last one is computed automatically from your inputs, not just a checkbox you tick).
- **Journal**: list of all trades with status (open/closed, win/loss) and your note.
- **Trade detail**: close a trade with an exit price — P/L and R-multiple are computed automatically.

## Roadmap (not built yet)

**Phase 2 — stats:** win rate / avg win vs avg loss / profit factor dashboard, equity curve + max drawdown, tags (setup, session, timeframe).

**Phase 3 — discipline protections:** daily loss limit lockout, cooldown after 2 losses in a row, rules-broken counter, emotion tag per trade.

**Phase 4 — extras:** economic calendar alerts, fee/spread tracker, chart screenshots per trade, weekly review page, a "ready for real money" graduation check (100 trades, positive avg R, 90%+ rules followed, drawdown under a limit).

Build these incrementally — Phase 1 alone is enough to start using for position sizing and journaling discipline.
