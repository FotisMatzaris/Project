import { useEffect, useState } from 'react'
import { getEntries, getFields } from './api'
import AppShell from './AppShell.jsx'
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
  const [focusSignal, setFocusSignal] = useState(0)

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

  // «+ Νέο χωράφι»: πάει στη σελίδα Χωράφια και ζητάει κέρσορα στο όνομα.
  function startNewField() {
    window.location.hash = '#/fields'
    setFocusSignal((n) => n + 1)
  }

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      fields={activeFields}
      route={route}
      onNewField={startNewField}
    >
      {(notice || error) && (
        <p className="alert page-alert" role="alert">
          {notice || error}
        </p>
      )}

      {route === 'fields' ? (
        <FieldsPage
          fields={activeFields}
          setFields={setFields}
          loading={loading}
          focusSignal={focusSignal}
        />
      ) : (
        <HomePage user={user} entries={entries} fields={fields} loading={loading} />
      )}
    </AppShell>
  )
}

export default App