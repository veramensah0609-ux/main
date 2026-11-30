import type { Direction } from './types'

export interface SizeCalcInput {
  accountSize: number
  riskPercent: number
  entry: number
  stop: number
  direction: Direction
  rewardMultiple: number
}

export interface SizeCalcResult {
  valid: boolean
  error?: string
  dollarRisk: number
  perUnitRisk: number
  exactShares: number
  shares: number
  target: number
  potentialProfit: number
}

export function calcPositionSize(input: SizeCalcInput): SizeCalcResult {
  const { accountSize, riskPercent, entry, stop, direction, rewardMultiple } = input

  if (!(accountSize > 0) || !(riskPercent > 0) || !(entry > 0) || !(stop > 0)) {
    return { valid: false, error: 'Fill in account size, risk %, entry, and stop.', dollarRisk: 0, perUnitRisk: 0, exactShares: 0, shares: 0, target: 0, potentialProfit: 0 }
  }

  const perUnitRisk = direction === 'long' ? entry - stop : stop - entry

  if (!(perUnitRisk > 0)) {
    return {
      valid: false,
      error: direction === 'long' ? 'Stop must be below entry for a long.' : 'Stop must be above entry for a short.',
      dollarRisk: 0,
      perUnitRisk: 0,
      exactShares: 0,
      shares: 0,
      target: 0,
      potentialProfit: 0,
    }
  }

  const dollarRisk = accountSize * (riskPercent / 100)
  const exactShares = dollarRisk / perUnitRisk
  const shares = Math.floor(exactShares)
  const target = direction === 'long' ? entry + rewardMultiple * perUnitRisk : entry - rewardMultiple * perUnitRisk
  const potentialProfit = shares * perUnitRisk * rewardMultiple

  if (shares < 1) {
    return {
      valid: false,
      error: 'Position size rounds to 0 shares — risk % too small, or stop too far from entry.',
      dollarRisk,
      perUnitRisk,
      exactShares,
      shares,
      target,
      potentialProfit,
    }
  }

  return { valid: true, dollarRisk, perUnitRisk, exactShares, shares, target, potentialProfit }
}

export function calcRMultiple(trade: { direction: Direction; entry: number; stop: number; exitPrice: number }): number {
  const perUnitRisk = trade.direction === 'long' ? trade.entry - trade.stop : trade.stop - trade.entry
  const move = trade.direction === 'long' ? trade.exitPrice - trade.entry : trade.entry - trade.exitPrice
  if (!(perUnitRisk > 0)) return 0
  return move / perUnitRisk
}

export function calcPnl(trade: { direction: Direction; entry: number; shares: number; exitPrice: number }): number {
  const move = trade.direction === 'long' ? trade.exitPrice - trade.entry : trade.entry - trade.exitPrice
  return move * trade.shares
}
