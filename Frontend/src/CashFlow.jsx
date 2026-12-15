import { useState } from 'react'
import CardHead from './CardHead.jsx'
import { eurShort, eurSigned } from './entries'

// Ταμειακή ροή: έσοδα και έξοδα για 6 μήνες. Πατώντας έναν μήνα βλέπεις τα ποσά του από κάτω.
export function CashFlow({ months }) {
  const [picked, setPicked] = useState(null)
  // Αν δεν έχει επιλεγεί μήνας (ή δεν φαίνεται πια), δείχνουμε τον τελευταίο.
  const current = months.find((m) => m.month === picked) ?? months[months.length - 1]
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]))
  // Ένα πολύ μικρό ποσό φαίνεται τουλάχιστον σαν λεπτή γραμμή. Το μηδέν δεν φαίνεται.
  const height = (value) => (value > 0 ? `${Math.max(2, (value / max) * 100)}%` : '0')

  return (
    <section className="card line-green">
      <CardHead icon="flow" tone="income" title="Ταμειακή ροή" subtitle="6 μήνες · πάτα έναν μήνα">
        <div className="legend" aria-hidden="true">
          <span>
            <i /> Έσοδα
          </span>
          <span>
            <i className="is-out" /> Έξοδα
          </span>
        </div>
      </CardHead>

      <div className="flow" role="group" aria-label="Έσοδα και έξοδα ανά μήνα">
        {months.map((m) => (
          <button
            key={m.month}
            type="button"
            className="flow-month"
            aria-pressed={m === current}
            aria-label={`${m.label}: έσοδα ${eurShort(m.income)}, έξοδα ${eurShort(m.expense)}`}
            onClick={() => setPicked(m.month)}
          >
            <span className="flow-bars">
              <i style={{ height: height(m.income) }} />
              <i className="is-out" style={{ height: height(m.expense) }} />
            </span>
            <span className="flow-name">{m.label}</span>
          </button>
        ))}
      </div>

      <div className="readout" aria-live="polite">
        <div>
          <span>Έσοδα {current.label}</span>
          <b className="pos">{eurShort(current.income)}</b>
        </div>
        <div>
          <span>Έξοδα {current.label}</span>
          <b className="neg">{eurShort(current.expense)}</b>
        </div>
        <div>
          <span>Καθαρό</span>
          <b className={current.net < 0 ? 'neg' : undefined}>{eurSigned(current.net)}</b>
        </div>
      </div>
    </section>
  )
}

// Μικρή γραμμή τάσης μέσα στα κουτάκια Έσοδα / Έξοδα.
export function Spark({ values, tone }) {
  const max = Math.max(...values)
  if (max === 0) return null
  const points = values.map((v, i) => [
    (i / (values.length - 1)) * 120,
    31 - (v / max) * 27, // το μηδέν είναι πάντα κάτω, για να μη μεγαλοποιείται η διαφορά
  ])
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`).join(' ')

  return (
    <svg
      className={`spark tone-${tone}`}
      viewBox="0 0 120 34"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="spark-area" d={`${line} L120 34 L0 34 Z`} />
      <path className="spark-line" d={line} pathLength="1" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
