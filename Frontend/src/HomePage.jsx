import { CashFlow, Spark } from './CashFlow.jsx'
import CardHead from './CardHead.jsx'
import { num } from './crops'
import { categoryLabel, eurShort, eurSigned, splitEur, todayIso, totals } from './entries'
import EntryList from './EntryList.jsx'
import { FieldPlot, FieldStats } from './FieldPlot.jsx'
import Icon from './Icon.jsx'
import TasksCard from './TasksCard.jsx'
import {
  expensesByCategory,
  fieldResults,
  inPeriod,
  lastSixMonths,
  maxPerStremma,
  periodAccusative,
  periodShort,
  previousPeriod,
  yearOf,
} from './stats'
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

// Κουτάκι Έσοδα ή Έξοδα: ποσό, μεταβολή από την προηγούμενη περίοδο και γραμμή 6 μηνών.
function Tile({ title, icon, tone, value, before, beforeName, trend }) {
  // Ποσοστό υπάρχει μόνο αν υπήρχε κάτι πριν: δεν διαιρούμε με το μηδέν.
  const change = before > 0 ? Math.round(((value - before) / before) * 100) : null
  const sign = change > 0 ? '+' : change < 0 ? '−' : '±'
  return (
    <div className={`tile tile-${tone}`}>
      <div className="tile-top">
        {title}
        <span className={`tile-ico tone-${tone}`}>
          <Icon name={icon} />
        </span>
      </div>
      <strong>
        <BigEur value={value} />
      </strong>
      <span className="tile-sub">
        {change === null ? (
          `Τίποτα ${beforeName}`
        ) : (
          <>
            <span className="chg">
              {sign}
              {Math.abs(change)}%
            </span>{' '}
            από {beforeName}
          </>
        )}
      </span>
      <Spark values={trend} tone={tone} />
    </div>
  )
}

// Παρατήρηση από τα δεδομένα: το χωράφι με το μεγαλύτερο κόστος ανά στρέμμα φέτος.
function Insight({ results, entries, year }) {
  const top = results.filter((r) => r.costPer > 0).sort((a, b) => b.costPer - a.costPer)[0]
  if (!top) return null

  const categories = expensesByCategory(entries.filter((e) => e.fieldId === top.field.id))
    .slice(0, 2)
    .map(([code]) => categoryLabel('Expense', code).toLowerCase())

  return (
    <section className="insight">
      <span className="bulb">
        <Icon name="bulb" />
      </span>
      <div>
        <h2>
          Το «{top.field.name}» κοστίζει {eurShort(Math.round(top.costPer * 10) / 10)} το στρέμμα
        </h2>
        <p>
          Το {year} {top.net < 0 ? 'βγαίνει με ζημιά' : 'αφήνει καθαρά'}{' '}
          {eurShort(Math.abs(top.net))}. Ξόδεψες πιο πολλά σε: {categories.join(' και ')}.
        </p>
        <a className="text-link" href="#/reports">
          Δες την ανάλυση <Icon name="right" />
        </a>
      </div>
    </section>
  )
}

// Αρχική σελίδα. Η μπάντα, τα κουτάκια και οι κατηγορίες ακολουθούν την περίοδο που διάλεξες επάνω.
function HomePage({
  user,
  entries,
  fields,
  tasks,
  period,
  loading,
  onEditEntry,
  onNewEntry,
  onToggleTask,
  onEditTask,
  onNewTask,
}) {
  const today = todayIso()
  const year = yearOf(period)
  const now = inPeriod(entries, period)
  const { income, expense, net } = totals(now)
  const before = totals(inPeriod(entries, previousPeriod(period)))
  const hadBefore = before.income + before.expense > 0
  const beforeName = periodAccusative(previousPeriod(period))
  // Στρογγυλοποίηση σε λεπτά: η αφαίρεση δεκαδικών στη JavaScript αφήνει μικρά λάθη.
  const difference = Math.round((net - before.net) * 100) / 100

  const months = lastSixMonths(entries, period, today)
  const byCategory = expensesByCategory(now)
  const yearEntries = inPeriod(entries, year)
  const activeFields = fields.filter((f) => !f.archivedAt)
  const results = fieldResults(activeFields, yearEntries)
  const maxPer = maxPerStremma(results)
  const recent = entries.slice(0, 5)

  const hasMoney = income + expense > 0
  const incomeShare = hasMoney ? Math.round((income / (income + expense)) * 100) : 0

  return (
    <main className="page home">
      <header className="page-band home-band">
        <div>
          <span className="eyebrow">
            {new Date().toLocaleDateString('el-GR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </span>
          <h1>
            {greeting()}, {firstNameVocative(user.fullName)}
          </h1>
          <p>Τι σου άφησε η εκμετάλλευση {periodAccusative(period)}.</p>
        </div>

        <div className="balance">
          <span className="eyebrow">Καθαρό υπόλοιπο · {periodShort(period)}</span>
          <strong className={`balance-amount${net < 0 ? ' is-negative' : ''}`}>
            <BigEur value={net} />
          </strong>
          {hadBefore && (
            <span className="delta">
              <Icon name={difference < 0 ? 'down' : 'up'} />
              {eurSigned(difference)} από {beforeName}
            </span>
          )}
          <div
            className={`balance-bar${hasMoney ? '' : ' is-empty'}`}
            role="img"
            aria-label={`Έσοδα ${eurShort(income)}, έξοδα ${eurShort(expense)}`}
          >
            <i style={{ width: `${incomeShare}%` }} />
          </div>
          {hasMoney ? (
            <div className="balance-legend">
              <span>
                Έσοδα <b>{incomeShare}%</b>
              </span>
              <span>
                Έξοδα <b>{100 - incomeShare}%</b>
              </span>
            </div>
          ) : (
            <div className="balance-legend">Καμία κίνηση σε αυτή την περίοδο</div>
          )}
        </div>

        <svg
          className="home-rows"
          viewBox="0 0 400 200"
          preserveAspectRatio="xMaxYMid slice"
          aria-hidden="true"
        >
          <path d="M120 210C200 150 300 120 420 110M140 210C220 158 310 132 420 124M160 210C240 166 320 144 420 138M180 210C258 174 330 156 420 152M200 210C276 182 340 168 420 166M220 210C294 190 350 180 420 180M260 -10C300 30 360 50 420 56M240 -10C286 40 352 64 420 72M220 -10C272 50 344 78 420 88" />
        </svg>
      </header>

      {/* Γρήγορα κουμπιά: «πατάνε» πάνω στο κάτω μέρος της μπάντας. */}
      <div className="quick">
        <button type="button" className="quick-btn" onClick={() => onNewEntry('Expense')}>
          <span className="quick-ico tone-expense">
            <Icon name="out" />
          </span>
          Έξοδο
        </button>
        <button type="button" className="quick-btn" onClick={() => onNewEntry('Income')}>
          <span className="quick-ico tone-income">
            <Icon name="in" />
          </span>
          Έσοδο
        </button>
        <a className="quick-btn" href="#/reports">
          <span className="quick-ico tone-grape">
            <Icon name="chart" />
          </span>
          Αναφορά
        </a>
      </div>

      <div className="home-grid">
        <div className="home-col">
          <div className="tiles">
            <Tile
              title="Έσοδα"
              icon="in"
              tone="income"
              value={income}
              before={before.income}
              beforeName={beforeName}
              trend={months.map((m) => m.income)}
            />
            <Tile
              title="Έξοδα"
              icon="out"
              tone="expense"
              value={expense}
              before={before.expense}
              beforeName={beforeName}
              trend={months.map((m) => m.expense)}
            />
          </div>
          <CashFlow months={months} />
        </div>

        <div className="home-col home-side">
          <div className="home-col">
            <TasksCard
              tasks={tasks}
              fields={fields}
              loading={loading}
              onToggle={onToggleTask}
              onEdit={onEditTask}
              onNew={onNewTask}
            />
            <section className="card line-blue">
              <CardHead
                icon="list"
                tone="neutral"
                title="Πρόσφατες κινήσεις"
                subtitle="Οι τελευταίες καταγραφές σου"
              >
                <a className="text-link" href="#/moves">
                  Όλες <Icon name="right" />
                </a>
              </CardHead>
              {loading ? (
                <p className="muted">Φόρτωση…</p>
              ) : recent.length === 0 ? (
                <div className="empty-state">
                  <p>Δεν έχεις ακόμα καταχωρήσεις.</p>
                  <button type="button" onClick={() => onNewEntry('Expense')}>
                    Πρόσθεσε την πρώτη
                  </button>
                </div>
              ) : (
                <EntryList entries={recent} fields={fields} onEdit={onEditEntry} />
              )}
            </section>
          </div>

          <div className="home-col">
            <Insight results={results} entries={yearEntries} year={year} />

            <section className="card line-red">
              <CardHead
                icon="pie"
                tone="expense"
                title="Πού πήγαν τα έξοδα"
                subtitle={`${periodShort(period)} · ${eurShort(expense)}`}
              />
              {byCategory.length === 0 ? (
                <p className="muted">Κανένα έξοδο σε αυτή την περίοδο.</p>
              ) : (
                <ul className="cats">
                  {byCategory.map(([code, amount]) => (
                    <li key={code}>
                      <span>{categoryLabel('Expense', code)}</span>
                      <b>{eurShort(amount)}</b>
                      <span className="track">
                        <i style={{ width: `${(amount / byCategory[0][1]) * 100}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>

      {results.length > 0 && (
        <section>
          <CardHead
            icon="map"
            tone="grape"
            title="Τα χωράφια σου"
            subtitle={`Καθαρό αποτέλεσμα για το ${year}`}
          >
            <a className="text-link" href="#/fields">
              Όλα <Icon name="right" />
            </a>
          </CardHead>
          <ul className="plots">
            {results.slice(0, 6).map((r) => (
              <li key={r.field.id}>
                <a className="plot-card" href="#/fields">
                  <FieldPlot field={r.field} />
                  <div className="plot-body">
                    <div className="plot-top">
                      <strong>{r.field.name}</strong>
                      <span>{num(r.field.sizeInStremmata)} στρ.</span>
                    </div>
                    <span className="plot-crop">{r.field.cropType}</span>
                    <FieldStats result={r} max={maxPer} />
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}

export default HomePage
