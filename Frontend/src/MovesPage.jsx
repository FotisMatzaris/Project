import { useState } from 'react'
import { categoryLabel, eurShort, eurSigned, totals } from './entries'
import EntryList from './EntryList.jsx'
import Icon from './Icon.jsx'
import { inPeriod, periodLabel } from './stats'

const FILTERS = [
  ['all', 'Όλες'],
  ['Income', 'Έσοδα'],
  ['Expense', 'Έξοδα'],
]

// Πεζά και χωρίς τόνους, ώστε το «πετρελαιο» να βρίσκει το «Πετρέλαιο».
const plain = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ς/g, 'σ')

// Σελίδα «Κινήσεις»: όλες οι καταχωρήσεις της περιόδου, με αναζήτηση και φίλτρο.
function MovesPage({ entries, fields, period, loading, onEditEntry }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  const fieldName = (id) => fields.find((f) => f.id === id)?.name ?? 'Γενικό'
  const wanted = plain(query.trim())
  const list = inPeriod(entries, period).filter(
    (e) =>
      (filter === 'all' || e.kind === filter) &&
      plain(
        `${categoryLabel(e.kind, e.category)} ${fieldName(e.fieldId)} ${e.note ?? ''}`,
      ).includes(wanted),
  )
  const sums = totals(list)

  return (
    <main className="page page-narrow">
      <header className="page-title">
        <span className="eyebrow">{periodLabel(period)}</span>
        <h1>Κινήσεις</h1>
        <p>
          Έσοδα <b className="pos">{eurShort(sums.income)}</b> · Έξοδα{' '}
          <b className="neg">{eurShort(sums.expense)}</b> · Καθαρό <b>{eurSigned(sums.net)}</b>
        </p>
      </header>

      <label className="search">
        <Icon name="search" />
        <input
          type="search"
          aria-label="Αναζήτηση στις κινήσεις"
          placeholder="Αναζήτηση, π.χ. λιπάσματα"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>

      <div className="chips" role="group" aria-label="Φίλτρο">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="chip"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="card">
        {loading ? (
          <p className="muted">Φόρτωση…</p>
        ) : list.length === 0 ? (
          <p className="empty-state">Δεν βρέθηκαν κινήσεις. Δοκίμασε άλλη περίοδο ή άλλο φίλτρο.</p>
        ) : (
          <EntryList entries={list} fields={fields} onEdit={onEditEntry} />
        )}
      </section>
    </main>
  )
}

export default MovesPage
