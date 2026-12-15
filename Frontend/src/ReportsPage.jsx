import CardHead from './CardHead.jsx'
import { cropColor } from './crops'
import { downloadCsv } from './csv'
import { eurShort, eurSigned, totals } from './entries'
import Icon from './Icon.jsx'
import { fieldResults, inPeriod, yearOf } from './stats'

// Μπάρες γύρω από το μηδέν: τα κέρδη προς τα δεξιά, οι ζημιές προς τα αριστερά.
function NetBars({ rows }) {
  const low = Math.min(0, ...rows.map((r) => r.net))
  const high = Math.max(0, ...rows.map((r) => r.net))
  const span = high - low || 1
  const zero = (-low / span) * 100

  return (
    <ul className="hbars">
      {rows.map((r) => {
        const width = (Math.abs(r.net) / span) * 100
        return (
          <li key={r.name}>
            <span>{r.name}</span>
            <span className="hbar" style={{ '--zero': `${zero}%` }}>
              <i
                className={r.net < 0 ? 'is-loss' : undefined}
                style={{ left: `${r.net < 0 ? zero - width : zero}%`, width: `${width}%` }}
              />
            </span>
            <b className={r.net < 0 ? 'neg' : 'pos'}>{eurSigned(r.net)}</b>
          </li>
        )
      })}
    </ul>
  )
}

// Σελίδα «Αναφορές»: η χρονιά ανά χωράφι, και εξαγωγή για τον λογιστή.
function ReportsPage({ entries, fields, period, loading }) {
  const year = yearOf(period)
  const yearEntries = inPeriod(entries, year)
  // Μαζί και τα αρχειοθετημένα: ό,τι έγινε σε αυτά μέσα στη χρονιά μετράει.
  const results = fieldResults(fields, yearEntries).filter((r) => r.count > 0)
  const general = yearEntries.filter((e) => e.fieldId === null)

  const netRows = results
    .map((r) => ({ name: r.field.name, net: r.net }))
    .sort((a, b) => b.net - a.net)
  if (general.length > 0) netRows.push({ name: 'Γενικό', net: totals(general).net })

  const costs = results.filter((r) => r.costPer > 0).sort((a, b) => b.costPer - a.costPer)

  return (
    <main className="page page-narrow">
      <header className="page-title">
        <span className="eyebrow">Χρονιά {year}</span>
        <h1>Αναφορές</h1>
        <p>Ποιο χωράφι σου αφήνει τα περισσότερα.</p>
      </header>

      {loading ? (
        <p className="muted">Φόρτωση…</p>
      ) : yearEntries.length === 0 ? (
        <section className="card">
          <p className="empty-state">Δεν υπάρχουν καταχωρήσεις για το {year}.</p>
        </section>
      ) : (
        <>
          <section className="card line-green">
            <CardHead
              icon="chart"
              tone="income"
              title="Καθαρό ανά χωράφι"
              subtitle="Έσοδα μείον έξοδα, όλη η χρονιά"
            />
            <NetBars rows={netRows} />
          </section>

          <section className="card line-wheat">
            <CardHead
              icon="pie"
              tone="wheat"
              title="Κόστος ανά στρέμμα"
              subtitle="Πόσα ξόδεψες για κάθε στρέμμα"
            />
            {costs.length === 0 ? (
              <p className="muted">Κανένα έξοδο σε συγκεκριμένο χωράφι.</p>
            ) : (
              <ul className="hbars">
                {costs.map((r) => (
                  <li key={r.field.id}>
                    <span>{r.field.name}</span>
                    <span className="hbar">
                      <i
                        style={{
                          left: 0,
                          width: `${(r.costPer / costs[0].costPer) * 100}%`,
                          background: cropColor(r.field.cropType),
                        }}
                      />
                    </span>
                    <b>{eurShort(Math.round(r.costPer * 100) / 100)}</b>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <button
            type="button"
            className="secondary export"
            onClick={() => downloadCsv(yearEntries, fields, year)}
          >
            <Icon name="download" />
            Εξαγωγή για τον λογιστή (CSV)
          </button>
        </>
      )}
    </main>
  )
}

export default ReportsPage
