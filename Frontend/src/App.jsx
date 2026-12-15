import { useEffect, useState } from 'react'
import './App.css'
import './Shared.css'
import { getEntries, getFields } from './api'
import AppShell from './AppShell.jsx'
import EntryForm from './EntryForm.jsx'
import { shortDate, sortEntries, todayIso } from './entries'
import FieldsPage from './FieldsPage.jsx'
import HomePage from './HomePage.jsx'
import Icon from './Icon.jsx'
import MovesPage from './MovesPage.jsx'
import ReportsPage from './ReportsPage.jsx'
import { useRoute } from './route'

// Η εφαρμογή μετά τη σύνδεση: φορτώνει χωράφια και καταχωρήσεις μία φορά
// και δείχνει τη σελίδα που λέει το # της διεύθυνσης.
function App({ user, onLogout, notice }) {
  const route = useRoute()
  const [fields, setFields] = useState([]) // όλα, και τα αρχειοθετημένα
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Το παράθυρο καταχώρησης: null = κλειστό, { entry: null, kind } = νέα, { entry: {...} } = επεξεργασία.
  const [sheet, setSheet] = useState(null)
  // Η περίοδος που διάλεξε ο χρήστης επάνω δεξιά: '2026-12' ή '2026'. Ξεκινάει από τον τωρινό μήνα.
  const [period, setPeriod] = useState(() => todayIso().slice(0, 7))
  const [toast, setToast] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getFields(true), getEntries()])
      .then(([fieldData, entryData]) => {
        if (cancelled) return
        setFields(fieldData)
        setEntries(entryData)
      })
      .catch((e) => {
        if (!cancelled) setError(e.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Το μήνυμα «Αποθηκεύτηκε» φεύγει μόνο του μετά από 2,6 δευτερόλεπτα.
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  // Στη λίστα και στην πλαϊνή μπάρα φαίνονται μόνο τα ενεργά χωράφια.
  const activeFields = fields.filter((f) => !f.archivedAt)

  // Μετά την αποθήκευση: αντικαθιστούμε (επεξεργασία) ή προσθέτουμε (νέα), και ξαναταξινομούμε.
  function handleSaved(saved) {
    setEntries((prev) => sortEntries([...prev.filter((e) => e.id !== saved.id), saved]))
    setSheet(null)
    setToast(`Αποθηκεύτηκε στις ${shortDate(saved.date)}`)
  }

  function handleDeleted(id) {
    setEntries((prev) => prev.filter((e) => e.id !== id))
    setSheet(null)
    setToast('Η καταχώρηση διαγράφηκε')
  }

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      fields={activeFields}
      route={route}
      entries={entries}
      period={period}
      onPeriod={setPeriod}
      onNewEntry={() => setSheet({ entry: null, kind: 'Expense' })}
    >
      {(notice || error) && (
        <p className="alert page-alert" role="alert">
          {notice || error}
        </p>
      )}

      {route === 'fields' && (
        <FieldsPage
          fields={fields}
          setFields={setFields}
          entries={entries}
          period={period}
          loading={loading}
        />
      )}
      {route === 'moves' && (
        <MovesPage
          entries={entries}
          fields={fields}
          period={period}
          loading={loading}
          onEditEntry={(entry) => setSheet({ entry })}
        />
      )}
      {route === 'reports' && (
        <ReportsPage entries={entries} fields={fields} period={period} loading={loading} />
      )}
      {route === 'home' && (
        <HomePage
          user={user}
          entries={entries}
          fields={fields}
          period={period}
          loading={loading}
          onEditEntry={(entry) => setSheet({ entry })}
          onNewEntry={(kind) => setSheet({ entry: null, kind })}
        />
      )}

      {sheet && (
        <EntryForm
          entry={sheet.entry}
          kind={sheet.kind}
          fields={fields}
          onClose={() => setSheet(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}

      {/* Το κουτί υπάρχει πάντα, ώστε οι αναγνώστες οθόνης να διαβάζουν το κείμενο όταν μπαίνει μέσα. */}
      <div className="toast-area" role="status">
        {toast && (
          <span className="toast">
            <Icon name="check" />
            {toast}
          </span>
        )}
      </div>
    </AppShell>
  )
}

export default App
