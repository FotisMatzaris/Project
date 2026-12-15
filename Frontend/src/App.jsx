import { useEffect, useState } from 'react'
import { getEntries, getFields } from './api'
import AppShell from './AppShell.jsx'
import EntryForm from './EntryForm.jsx'
import { sortEntries } from './entries'
import FieldsPage from './FieldsPage.jsx'
import HomePage from './HomePage.jsx'
import { useRoute } from './route'
import './App.css'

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

  // Στη λίστα και στην πλαϊνή μπάρα φαίνονται μόνο τα ενεργά χωράφια.
  const activeFields = fields.filter((f) => !f.archivedAt)

  // Μετά την αποθήκευση: αντικαθιστούμε (επεξεργασία) ή προσθέτουμε (νέα), και ξαναταξινομούμε.
  function handleSaved(saved) {
    setEntries((prev) => sortEntries([...prev.filter((e) => e.id !== saved.id), saved]))
    setSheet(null)
  }

  function handleDeleted(id) {
    setEntries((prev) => prev.filter((e) => e.id !== id))
    setSheet(null)
  }

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      fields={activeFields}
      route={route}
      onNewEntry={() => setSheet({ entry: null, kind: 'Expense' })}
    >
      {(notice || error) && (
        <p className="alert page-alert" role="alert">
          {notice || error}
        </p>
      )}

      {route === 'fields' ? (
        <FieldsPage fields={fields} setFields={setFields} entries={entries} loading={loading} />
      ) : (
        <HomePage
          user={user}
          entries={entries}
          fields={fields}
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
    </AppShell>
  )
}

export default App