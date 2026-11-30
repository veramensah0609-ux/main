import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loadDisciplineSettings, loadFmpApiKey, saveDisciplineSettings, saveFmpApiKey, type DisciplineSettings } from '../lib/settings'
import { Card, Field, PageHeader, inputCls } from '../components/shared'

export default function Settings() {
  const [settings, setSettings] = useState<DisciplineSettings>(loadDisciplineSettings())
  const [apiKey, setApiKey] = useState(loadFmpApiKey())
  const [saved, setSaved] = useState(false)

  function update<K extends keyof DisciplineSettings>(key: K, value: string) {
    setSettings((prev) => ({ ...prev, [key]: Number(value) }))
    setSaved(false)
  }

  function handleSave() {
    saveDisciplineSettings(settings)
    saveFmpApiKey(apiKey)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Your discipline rules and graduation targets"
        right={
          <Link to="/glossary" className="text-xs font-semibold underline underline-offset-2 opacity-70 pt-1.5">
            Glossary
          </Link>
        }
      />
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
          <h2 className="text-sm font-bold">Market data &amp; news</h2>
          <p className="text-xs opacity-50 -mt-2">
            Your own free API key from{' '}
            <a href="https://site.financialmodelingprep.com" target="_blank" rel="noreferrer" className="underline">
              financialmodelingprep.com
            </a>
            . Stored only in this browser and sent directly to their API — never to us. Powers the live price/volatility
            lookup on New Trade and the earnings-date warning. Note: earnings events only — full macro calendar (CPI, NFP,
            FOMC) needs a paid plan.
          </p>
          <Field label="API key">
            <input
              className={inputCls}
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value)
                setSaved(false)
              }}
              placeholder="Paste your API key"
            />
          </Field>
          <Field label="Warn if earnings are within this many days">
            <input
              className={inputCls}
              type="number"
              inputMode="numeric"
              value={settings.earningsWarningDays}
              onChange={(e) => update('earningsWarningDays', e.target.value)}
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
