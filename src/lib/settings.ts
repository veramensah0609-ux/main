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

const DISCIPLINE_KEY = 'trade-journal:discipline-settings'

export interface DisciplineSettings {
  dailyLossLimitPercent: number
  cooldownLossCount: number
  rulesFollowedTargetPercent: number
  graduationTradesTarget: number
  graduationDrawdownLimitPercent: number
  atrMultiplier: number
  earningsWarningDays: number
}

const disciplineFallback: DisciplineSettings = {
  dailyLossLimitPercent: 3,
  cooldownLossCount: 2,
  rulesFollowedTargetPercent: 90,
  graduationTradesTarget: 100,
  graduationDrawdownLimitPercent: 10,
  atrMultiplier: 1.5,
  earningsWarningDays: 3,
}

export function loadDisciplineSettings(): DisciplineSettings {
  try {
    const raw = localStorage.getItem(DISCIPLINE_KEY)
    if (!raw) return disciplineFallback
    return { ...disciplineFallback, ...JSON.parse(raw) }
  } catch {
    return disciplineFallback
  }
}

export function saveDisciplineSettings(settings: DisciplineSettings): void {
  try {
    localStorage.setItem(DISCIPLINE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage errors (private mode, quota)
  }
}

const WEEKLY_LESSONS_KEY = 'trade-journal:weekly-lessons'

export function loadWeeklyLesson(weekStartISO: string): string {
  try {
    const raw = localStorage.getItem(WEEKLY_LESSONS_KEY)
    if (!raw) return ''
    const map = JSON.parse(raw) as Record<string, string>
    return map[weekStartISO] ?? ''
  } catch {
    return ''
  }
}

export function saveWeeklyLesson(weekStartISO: string, text: string): void {
  try {
    const raw = localStorage.getItem(WEEKLY_LESSONS_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {}
    map[weekStartISO] = text
    localStorage.setItem(WEEKLY_LESSONS_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors (private mode, quota)
  }
}

const FMP_API_KEY_STORAGE = 'trade-journal:fmp-api-key'

export function loadFmpApiKey(): string {
  try {
    return localStorage.getItem(FMP_API_KEY_STORAGE) ?? ''
  } catch {
    return ''
  }
}

export function saveFmpApiKey(key: string): void {
  try {
    localStorage.setItem(FMP_API_KEY_STORAGE, key.trim())
  } catch {
    // ignore storage errors (private mode, quota)
  }
}
