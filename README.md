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

## What's built (Phase 2)

- **Tags**: trades can be tagged with a setup (free text with suggestions), a session (London/NY/Tokyo/Other), and a timeframe at entry.
- **Dashboard**: win rate, profit factor, avg win vs avg loss, avg R-multiple, and total P/L as stat tiles; an equity curve (cumulative P/L over closed trades) with hover tooltip and max drawdown; win-rate/avg-R breakdowns by session, setup, and timeframe so patterns like "I only win in the NY session" become visible once you have enough closed trades.

## What's built (Phase 3 — discipline protections)

- **Daily loss limit**: configurable % of account (default 3%). Once today's realized loss hits it, new-trade entry is locked until the next calendar day — you can still view Dashboard/Journal and close open trades.
- **Cooldown after N losses in a row** (default 2): locks new entries for the rest of the day to stop revenge trading.
- **Rules-broken tracking**: closing a trade asks "did you follow your plan?" — Dashboard shows your rules-followed % and the total P/L of trades where you didn't.
- **Emotion tag per trade** (calm, rushed, fearful, FOMO) at entry, with a win-rate/avg-R breakdown by emotion on the Dashboard.
- **Settings page**: daily loss limit %, cooldown count, graduation targets, and the default ATR multiplier are all configurable here (gear icon in the bottom nav).

## What's built (Phase 4 — extras, minus news calendar)

- **Suggested stop (volatility-based)**: an optional, collapsed-by-default helper on the New Trade form — enter your own recent range/ATR and a multiplier, and it suggests a stop distance you can accept or ignore. It's explicitly labeled "verify against your own chart" — it never pretends to replace real technical analysis (the checklist still requires a real invalidation point).
- **Fee/spread tracker**: a fees field per trade; Trade Detail and the Dashboard show both gross P/L and net P/L (after fees).
- **Screenshot attach**: attach, replace, or remove one chart screenshot per trade, stored locally in IndexedDB.
- **Weekly review page**: best and worst trade (by R-multiple) for the current Mon–Sun week, plus a saved "lesson learned" note — linked from the Dashboard.
- **Real-money graduation check**: a Dashboard card showing pass/fail against trades logged, average R, rules-followed %, and max drawdown (all targets configurable in Settings), with an overall Ready / Not yet banner.
- **Live price, volatility & earnings check** (New Trade and Calculator): bring your own free [Financial Modeling Prep](https://site.financialmodelingprep.com) API key (Settings → Market data & news — stored only in your browser, sent directly to their API, never to us) to fetch the current price (one tap to use as entry), a real 14-day ATR computed from actual historical highs/lows (one tap to feed into the stop-suggestion helper), and an "earnings in N days" warning for the symbol you typed. Note: this is earnings-date coverage only — a full macro economic calendar (CPI, NFP, FOMC) needs a paid FMP plan, so that part of the original news-alert idea isn't built.
- **Glossary**: a searchable page explaining every trading term the app uses (stop-loss, R-multiple, ATR, profit factor, drawdown, session, etc.) in plain English, linked from Calculator, New Trade, and Settings.
- **Live price chart** (Calculator and New Trade): the live-data check now also draws a candlestick chart of the last ~30 daily bars, with your entry/stop/target drawn on it as dashed reference lines — so stop placement is checked against real price action (recent highs/lows) instead of typed blind into an empty field. Hover a candle for its open/high/low/close.

## Known gaps / honest limitations

- **Spread** isn't tracked separately from fees — there's one generic "fees" field per trade, not a forex-style bid/ask spread cost. Ask if you want it split out.
- **Full macro economic calendar** (CPI, NFP, FOMC) isn't built — confirmed paid-only on Financial Modeling Prep's free tier; only earnings-date warnings are live.
- **No cross-device sync.** Everything is local to one browser (IndexedDB/localStorage) — using this on your phone and a laptop gives you two separate, unrelated journals. No export/import or backup exists yet, so clearing site data or switching devices loses your history.
- **No manual light/dark toggle** — it only follows your system setting.
- **The pre-trade checklist's 4 questions are fixed**, not customizable per-trader.
- **Journal has no filtering/search** — fine for dozens of trades, will get unwieldy at hundreds.

## Recommended next additions

- **Export/backup** (CSV or JSON download, and an import) — the single biggest risk right now given everything is local-only.
- **Live tracking on open trades**: current price vs. your logged entry/stop/target for trades still open, so the app is useful during a trade, not just before and after.
- **Watchlist**: save symbols you check often instead of retyping them.
- **Practice/paper-trading mode**: run the full workflow without it counting as a real trade, tagged separately in stats, for learning the app risk-free.
- **Spread as its own field**, separate from fees, for forex traders specifically.
- **Journal filtering** by tag/session/emotion/date range once trade volume grows.
- **Manual theme toggle**, independent of system dark/light mode.

What this app deliberately will not do: tell you what or when to trade (buy/sell signals, auto-generated setups). That crosses from a tool into financial advice, which isn't something to hand a learning trader.

Build these incrementally — Phase 1 alone is enough to start using for position sizing and journaling discipline; Phase 2 is what tells you if your trading actually works; Phase 3 is what stops you from blowing it up on a bad day.
