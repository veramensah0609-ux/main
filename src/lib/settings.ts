const KEY = 'trade-journal:defaults'

export interface Defaults {
  accountSize: number
  riskPercent: number
  rewardMultiple: number
}

const fallback: Defaults = { accountSize: 10000, riskPercent: 1, rewardMultiple: 2 }

export function loadDefaults(): Defaults {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    return { ...fallback, ...JSON.parse(raw) }
  } catch {
    return fallback
  }
}

export function saveDefaults(defaults: Defaults): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(defaults))
  } catch {
    // ignore storage errors (private mode, quota)
  }
}
