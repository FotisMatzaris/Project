import { useEffect, useState } from 'react'
import { getMe, logout, setUnauthorizedHandler } from './api'
import App from './App.jsx'
import AuthCard from './AuthCard.jsx'
import './Auth.css'

// Μηνύματα όταν η σύνδεση με Google γυρνάει με πρόβλημα (/app/?google=...).
const GOOGLE_MESSAGES = {
  failed: 'Η σύνδεση με Google δεν ολοκληρώθηκε. Δοκίμασε ξανά.',
  exists: 'Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδέσου με τον κωδικό σου.',
  locked: 'Πολλές λάθος προσπάθειες. Δοκίμασε ξανά σε 5 λεπτά.',
  unavailable: 'Η σύνδεση με Google δεν είναι διαθέσιμη αυτή τη στιγμή.',
}

// Διαβάζει το ?google=... που έστειλε το backend και επιστρέφει το μήνυμα.
function googleMessage() {
  const code = new URLSearchParams(window.location.search).get('google')
  if (!code) return ''
  return GOOGLE_MESSAGES[code] ?? GOOGLE_MESSAGES.failed
}

// Σβήνει το ?google=... από τη διεύθυνση, ώστε να μην ξαναβγεί το μήνυμα με F5.
function clearGoogleParam() {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('google')) return
  url.searchParams.delete('google')
  window.history.replaceState(null, '', url.pathname + url.search)
}

// Αποφασίζει τι βλέπει ο χρήστης: την κάρτα σύνδεσης ή την εφαρμογή.
function AuthGate() {
  const [status, setStatus] = useState('loading') // loading | guest | user | error
  const [user, setUser] = useState(null)
  const [message, setMessage] = useState(googleMessage)

  useEffect(() => {
    let cancelled = false
    clearGoogleParam()

    setUnauthorizedHandler(() => {
      setUser(null)
      setMessage('Η σύνδεσή σου έληξε. Συνδέσου ξανά.')
      setStatus('guest')
    })

    getMe()
      .then((me) => {
        if (cancelled) return
        if (me) enter(me)
        else setStatus('guest')
      })
      .catch((e) => {
        if (cancelled) return
        setMessage(e.message)
        setStatus('error')
      })

    return () => {
      cancelled = true
      setUnauthorizedHandler(() => {})
    }
  }, [])

  function enter(me) {
    window.history.replaceState(null, '', '/app/') // φεύγει το ?auth=login
    setMessage('')
    setUser(me)
    setStatus('user')
  }

  async function handleLogout() {
    setMessage('')
    try {
      await logout()
      window.location.assign('/')
    } catch (e) {
      setMessage(e.message)
    }
  }

  if (status === 'loading') {
    return <p className="gate-message">Φόρτωση…</p>
  }

  if (status === 'error') {
    return (
      <div className="gate-message">
        <p role="alert">{message}</p>
        <button type="button" onClick={() => window.location.reload()}>
          Δοκίμασε ξανά
        </button>
      </div>
    )
  }

  if (status === 'guest') {
    return <AuthCard notice={message} onSuccess={enter} />
  }

  return (
    <>
      <header className="topbar">
        <strong className="topbar-brand">Stremma</strong>
        <span className="topbar-name">{user.fullName}</span>
        <button type="button" className="secondary" onClick={handleLogout}>
          Αποσύνδεση
        </button>
      </header>
      {message && (
        <p className="alert topbar-alert" role="alert">
          {message}
        </p>
      )}
      <App />
    </>
  )
}

export default AuthGate