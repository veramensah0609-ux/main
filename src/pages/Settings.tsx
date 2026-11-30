import { useState } from 'react'
import { loadDisciplineSettings, saveDisciplineSettings, type DisciplineSettings } from '../lib/settings'
import { Card, Field, PageHeader, inputCls } from '../components/shared'

export default function Settings() {
  const [settings, setSettings] = useState<DisciplineSettings>(loadDisciplineSettings())
  const [saved, setSaved] = useState(false)

  function update<K extends keyof DisciplineSettings>(key: K, value: string) {
    setSettings((prev) => ({ ...prev, [key]: Number(value) }))
    setSaved(false)
  }

  function handleSave() {
    saveDisciplineSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your discipline rules and graduation targets" />
      <div className="px-4 space-y-4">
        <Card className="p-4 space-y-4">
          <h2 className="text-sm font-bold">Discipline protections</h2>
          <Field label="Daily loss limit (% of account)">
            <input
              className={inputCls}
              type="number"
              inputMode="decimal"
              value={settings.dailyLossLimitPercent}
              onChange={(e) => update('dailyLossLimitPercent', e.target.value)}
            />
          </Field>
          <Field label="Cooldown after this many losses in a row">
            <input
              className={inputCls}
              type="number"
              inputMode="numeric"
              value={settings.cooldownLossCount}
              onChange={(e) => update('cooldownLossCount', e.target.value)}
            />
          </Field>
          <Field label="Default ATR / volatility multiplier for stop suggestions">
            <input
              className={inputCls}
              type="number"
              inputMode="decimal"
              value={settings.atrMultiplier}
              onChange={(e) => update('atrMultiplier', e.target.value)}
            />
          </Field>
        </Card>

        <Card className="p-4 space-y-4">
          <h2 className="text-sm font-bold">Graduation targets</h2>
          <Field label="Trades logged">
            <input
              className={inputCls}
              type="number"
              inputMode="numeric"
              value={settings.graduationTradesTarget}
              onChange={(e) => update('graduationTradesTarget', e.target.value)}
            />
          </Field>
          <Field label="Rules followed (%)">
            <input
              className={inputCls}
              type="number"
              inputMode="decimal"
              value={settings.rulesFollowedTargetPercent}
              onChange={(e) => update('rulesFollowedTargetPercent', e.target.value)}
            />
          </Field>
          <Field label="Max drawdown allowed (% of account size)">
            <input
              className={inputCls}
              type="number"
              inputMode="decimal"
              value={settings.graduationDrawdownLimitPercent}
              onChange={(e) => update('graduationDrawdownLimitPercent', e.target.value)}
            />
          </Field>
        </Card>

        <button
          onClick={handleSave}
          className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-bold active:scale-[0.99] transition"
        >
          {saved ? 'Saved ✓' : 'Save settings'}
        </button>
      </div>
    </div>
  )
}
