import { useState } from 'react'
import { GLOSSARY } from '../lib/glossary'
import { Card, EmptyState, PageHeader, inputCls } from '../components/shared'

export default function Glossary() {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const filtered = q
    ? GLOSSARY.filter((e) => e.term.toLowerCase().includes(q) || e.definition.toLowerCase().includes(q))
    : GLOSSARY

  return (
    <div>
      <PageHeader title="Glossary" subtitle="Trading terms used in this app, in plain English" />
      <div className="px-4 space-y-3">
        <input
          className={inputCls}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a term…"
        />

        {filtered.length === 0 && <EmptyState text={`No terms match "${query}".`} icon="📖" />}

        {filtered.map((entry) => (
          <Card key={entry.term} className="p-4">
            <h2 className="font-bold text-sm mb-1">{entry.term}</h2>
            <p className="text-sm opacity-70 leading-relaxed">{entry.definition}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}
