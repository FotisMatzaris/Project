import { categoryLabel, eur, shortDate, splitEur, totals } from './entries'
import './Home.css'

// «Καλημέρα» το πρωί, «Καλησπέρα» μετά το μεσημέρι.
function greeting() {
  return new Date().getHours() < 12 ? 'Καλημέρα' : 'Καλησπέρα'
}

// Κλητική για τα πιο συνηθισμένα ελληνικά ονόματα: Φώτης -> Φώτη, Νίκος -> Νίκο, Κώστας -> Κώστα.
function firstNameVocative(fullName) {
  const first = fullName.trim().split(/\s+/)[0] ?? ''
  return first.endsWith('ς') ? first.slice(0, -1) : first
}

function Arrow({ up }) {
  return (
    <svg className="home-icon" viewBox="0 0 24 24" aria-hidden="true">
      {up ? <path d="M7 17 17 7M9 7h8v8" /> : <path d="M17 7 7 17M15 17H7V9" />}
    </svg>
  )
}

// Μεγάλο ποσό: τα ευρώ μεγάλα, τα λεπτά και το € μικρότερα (π.χ. 2.879 ,50 €).
function BigEur({ value }) {
  const { main, rest } = splitEur(value)
  return (
    <>
      {main}
      <small>{rest}</small>
    </>
  )
}

// Αρχική σελίδα: υπόλοιπο της χρονιάς, έσοδα/έξοδα, πρόσφατες κινήσεις, έξοδα ανά κατηγορία.
function HomePage({ user, entries, fields, loading, onEditEntry, onNewEntry }) {
  const year = new Date().getFullYear()
  const yearEntries = entries.filter((e) => e.date.startsWith(String(year)))
  const { income, expense, net } = totals(yearEntries)
  const incomeCount = yearEntries.filter((e) => e.kind === 'Income').length
  const expenseCount = yearEntries.length - incomeCount

  // Όνομα χωραφιού για κάθε καταχώρηση (και για αρχειοθετημένα χωράφια).
  const fieldName = (id) => fields.find((f) => f.id === id)?.name ?? 'Γενικό'

  // Έξοδα της χρονιάς ανά κατηγορία, από το μεγαλύτερο στο μικρότερο.
  // Σε λεπτά (ακέραιους), όπως στο totals(), για να μη βγαίνουν λάθη στρογγυλοποίησης.
  const cents = {}
  for (const e of yearEntries) {
    if (e.kind !== 'Expense') continue
    cents[e.category] = (cents[e.category] ?? 0) + Math.round(e.amount * 100)
  }
  const byCategory = Object.entries(cents)
    .map(([code, c]) => [code, c / 100])
    .sort((a, b) => b[1] - a[1])
  const maxCategory = byCategory[0]?.[1] ?? 0

  const recent = entries.slice(0, 6) // το backend τα στέλνει ήδη με τα πιο πρόσφατα πρώτα
  const today = new Date().toLocaleDateString('el-GR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const hasMoney = income + expense > 0
  const incomeShare = hasMoney ? (income / (income + expense)) * 100 : 0

  return (
    <main className="page">
      <header className="page-band home-band">
        <div>
          <span className="eyebrow">{today}</span>
          <h1>
            {greeting()}, {firstNameVocative(user.fullName)}
          </h1>
          <p>Η εικόνα της χρονιάς {year} με μια ματιά.</p>
        </div>

        <div className="balance">
          <span className="eyebrow">Καθαρό αποτέλεσμα {year}</span>
          <strong className={`balance-amount${net < 0 ? ' is-negative' : ''}`}>
            <BigEur value={net} />
          </strong>
          <div
            className={`balance-bar${hasMoney ? '' : ' is-empty'}`}
            role="img"
            aria-label={`Έσοδα ${eur(income)}, έξοδα ${eur(expense)}`}
          >
            <i style={{ width: `${incomeShare}%` }} />
          </div>
          <div className="balance-legend">
            <span>Έσοδα {eur(income)}</span>
            <span>Έξοδα {eur(expense)}</span>
          </div>
        </div>

        <svg
          className="band-rows"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 160C150 120 300 190 600 120M0 180C160 140 310 205 600 140M0 200C170 160 320 220 600 160" />
        </svg>
      </header>

      {/* Γρήγορα κουμπιά: «πατάνε» πάνω στο κάτω μέρος της μπάντας, όπως στο πρωτότυπο. */}
      <div className="quick" role="group" aria-label="Γρήγορη καταχώρηση">
        <button type="button" className="quick-btn" onClick={() => onNewEntry('Expense')}>
          <span className="quick-icon quick-out">
            <Arrow up />
          </span>
          Έξοδο
        </button>
        <button type="button" className="quick-btn" onClick={() => onNewEntry('Income')}>
          <span className="quick-icon quick-in">
            <Arrow />
          </span>
          Έσοδο
        </button>
      </div>

      <div className="home-grid">
        <div className="home-col">
          <div className="tiles">
            <div className="tile tile-in">
              <span className="tile-icon">
                <Arrow />
              </span>
              <span className="tile-label">Έσοδα {year}</span>
              <strong>
                <BigEur value={income} />
              </strong>
              <span className="tile-sub">
                {incomeCount} {incomeCount === 1 ? 'καταχώρηση' : 'καταχωρήσεις'}
              </span>
            </div>
            <div className="tile tile-out">
              <span className="tile-icon">
                <Arrow up />
              </span>
              <span className="tile-label">Έξοδα {year}</span>
              <strong>
                <BigEur value={expense} />
              </strong>
              <span className="tile-sub">
                {expenseCount} {expenseCount === 1 ? 'καταχώρηση' : 'καταχωρήσεις'}
              </span>
            </div>
          </div>

          <section className="card">
            <div className="card-head">
              <span className="head-icon head-icon-out" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 3v9l7.8 4.5A9 9 0 1 1 12 3z" />
                  <path d="M15 3.5A9 9 0 0 1 20.5 11H15z" />
                </svg>
              </span>
              <div>
                <h2>Πού πήγαν τα έξοδα</h2>
                <p>Ανά κατηγορία, για το {year}</p>
              </div>
            </div>

            {byCategory.length === 0 ? (
              <p className="muted">Δεν υπάρχουν έξοδα για το {year}.</p>
            ) : (
              <ul className="cat-list">
                {byCategory.map(([code, amount]) => (
                  <li key={code}>
                    <div className="cat-row">
                      <span>{categoryLabel('Expense', code)}</span>
                      <b>{eur(amount)}</b>
                    </div>
                    <div className="cat-bar">
                      <i style={{ width: `${(amount / maxCategory) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="card">
          <div className="card-head">
            <span className="head-icon head-icon-list" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
              </svg>
            </span>
            <div>
              <h2>Πρόσφατες κινήσεις</h2>
              <p>Οι τελευταίες καταχωρήσεις σου</p>
            </div>
          </div>

          {loading ? (
            <p className="muted">Φόρτωση…</p>
          ) : recent.length === 0 ? (
            <div className="entry-empty">
              <p className="muted">Δεν έχεις ακόμα καταχωρήσεις.</p>
              <button type="button" onClick={() => onNewEntry('Expense')}>
                + Πρόσθεσε την πρώτη
              </button>
            </div>
          ) : (
            <ul className="entry-list">
              {recent.map((e) => (
                <li key={e.id}>
                  {/* Όλη η γραμμή είναι κουμπί: πατώντας την ανοίγει η επεξεργασία. */}
                  <button
                    type="button"
                    className={`entry-row-btn ${e.kind === 'Income' ? 'is-income' : 'is-expense'}`}
                    onClick={() => onEditEntry(e)}
                  >
                    <span className="entry-icon">
                      <Arrow up={e.kind === 'Expense'} />
                    </span>
                    <span className="entry-text">
                      <b>{categoryLabel(e.kind, e.category)}</b>
                      <span>
                        {fieldName(e.fieldId)} · {shortDate(e.date)}
                      </span>
                      {e.note && <span className="entry-note">{e.note}</span>}
                    </span>
                    <strong className="entry-amount">
                      {e.kind === 'Income' ? '+' : '−'}
                      {eur(e.amount)}
                    </strong>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}

export default HomePage