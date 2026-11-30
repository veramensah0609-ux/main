export interface GlossaryEntry {
  term: string
  definition: string
}

export const GLOSSARY: GlossaryEntry[] = [
  { term: 'Long', definition: "A trade that makes money if the price goes up. You're betting the market rises." },
  { term: 'Short', definition: "A trade that makes money if the price goes down. You're betting the market falls." },
  { term: 'Entry price', definition: 'The price you plan to buy (long) or sell (short) at to open the trade.' },
  {
    term: 'Stop-loss',
    definition:
      'The price where you exit if the trade goes against you, to cap your loss. It should sit just past a real level on your chart — a recent swing low/high, support or resistance — not a round number picked at random.',
  },
  {
    term: 'Take-profit / target',
    definition: 'The price where you plan to exit if the trade goes your way and you want to lock in the gain.',
  },
  {
    term: 'Position size',
    definition:
      'How many shares/units/lots you buy or sell. Sized correctly, it means a losing trade always costs you the same small, known amount — not a guess.',
  },
  {
    term: 'Risk per trade',
    definition:
      'The amount (usually shown as a % of your account) you stand to lose if the trade hits your stop-loss. Keeping this small and consistent (commonly 1% or less) is one of the most important habits in trading.',
  },
  {
    term: 'R / R-multiple',
    definition:
      'A way to measure a trade in units of what you risked, instead of raw dollars, so trades of different sizes can be compared fairly. If you risked $100 and made $200, that trade was "+2R". If you risked $100 and lost $100, it was "-1R".',
  },
  {
    term: 'Target size (× risk)',
    definition:
      'Also called the "reward multiple." How many times your risk your take-profit is aiming for. A target size of 2 means: if you\'re risking $100, your target aims for a $200 profit — twice what you risked. Also written as a ratio like "2:1" (reward:risk).',
  },
  {
    term: 'Win rate',
    definition: 'The percentage of your closed trades that were winners.',
  },
  {
    term: 'Profit factor',
    definition:
      'Total money made on winning trades divided by total money lost on losing trades. Above 1 means you made more than you lost overall; below 1 means the opposite. Many traders aim for 1.5 or higher.',
  },
  {
    term: 'Average win / average loss',
    definition: 'The typical dollar amount of your winning trades vs. your losing trades.',
  },
  {
    term: 'Drawdown',
    definition:
      "The drop from your account's highest point so far down to a later low point. A big drawdown means you've given back a lot of what you made — this app tracks your largest one so far.",
  },
  {
    term: 'Equity curve',
    definition: 'A chart of your account value (or cumulative profit/loss) over time, trade by trade.',
  },
  {
    term: 'Typical daily move / ATR',
    definition:
      'A measure of how much a market usually moves in a day, based on its recent price history. Traders often call this "ATR" (Average True Range). Useful as a starting point for how far away to place a stop — too close and normal noise stops you out, too far and you risk too much.',
  },
  {
    term: 'Spread',
    definition:
      'The gap between the price you can buy at and the price you can sell at. It\'s a hidden cost on every trade, most noticeable in forex. This app currently tracks a generic "fees" amount per trade rather than spread separately — worth asking for if you want it split out.',
  },
  {
    term: 'Session',
    definition:
      'The window of the trading day tied to a major financial center — London, New York (NY), or Tokyo. Volatility and behavior can differ a lot by session, especially in forex.',
  },
  {
    term: 'Setup',
    definition: 'The pattern or reason you took the trade — e.g. "Breakout," "Pullback," "Reversal." Tagging it lets you see which setups actually work for you.',
  },
  {
    term: 'Timeframe',
    definition: 'The chart interval you based the trade on (e.g. M15 = 15-minute candles, H1 = hourly, D1 = daily).',
  },
  {
    term: 'Checklist',
    definition: 'The rules you must confirm before saving a new trade (trend checked, real stop, no news event, risk in range) — a guard against impulsive entries.',
  },
  {
    term: 'Followed plan',
    definition: 'Whether you stuck to your plan on a trade, logged when you close it. Lets you see what breaking your own rules actually costs you.',
  },
  {
    term: 'Daily loss limit',
    definition: "A cap on how much you're allowed to lose in one calendar day before the app locks new entries — a circuit breaker against spiraling losses.",
  },
  {
    term: 'Cooldown',
    definition: 'A forced pause on new entries after a set number of losses in a row today, to stop "revenge trading."',
  },
  {
    term: 'Breakeven',
    definition: 'A trade that closed at (or very near) your entry price — no real win or loss.',
  },
  {
    term: 'Earnings date',
    definition:
      "The day a company reports its financial results. Stocks often move sharply (in either direction) around this date, so many traders avoid holding through it.",
  },
]
