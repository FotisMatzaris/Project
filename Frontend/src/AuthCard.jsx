import { useEffect, useState } from 'react'
import { checkEmail, googleLoginUrl, login, register } from './api'

const MIN_PASSWORD = 8
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const TEXTS = {
  email: { title: 'Καλώς ήρθες!', button: 'Συνέχεια' },
  login: { title: 'Γράψε τον κωδικό σου', button: 'Σύνδεση' },
  signup: { title: 'Φτιάξε λογαριασμό', button: 'Δημιουργία λογαριασμού' },
  google: { title: 'Συνέχισε με Google' },
}

// Ποια πεδία φαίνονται σε κάθε βήμα. Τα υπόλοιπα λάθη βγαίνουν στο γενικό μήνυμα.
const VISIBLE = {
  email: ['email'],
  login: ['password'],
  signup: ['fullName', 'password'],
  google: [],
}

function AuthCard({ notice, onSuccess }) {
  const [step, setStep] = useState('email') // email | login | signup | google
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [sharedComputer, setSharedComputer] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState(notice)
  const [busy, setBusy] = useState(false)

  const cleanEmail = email.trim()

  // Αν ο χρήστης πατήσει «Πίσω» από τη σελίδα της Google, ο browser μπορεί να δείξει
  // την κάρτα όπως ήταν (με τα κουμπιά κλειδωμένα). Τα ξεκλειδώνουμε.
  useEffect(() => {
    const unlock = (e) => e.persisted && setBusy(false)
    window.addEventListener('pageshow', unlock)
    return () => window.removeEventListener('pageshow', unlock)
  }, [])

  function goTo(next) {
    setStep(next)
    setPassword('')
    setShowPassword(false)
    setErrors({})
    setGeneralError('')
  }

  function validate() {
    const found = {}
    if (step === 'email' && !EMAIL_PATTERN.test(cleanEmail))
      found.email = 'Γράψε ένα έγκυρο email.'
    if (step === 'signup' && !fullName.trim())
      found.fullName = 'Γράψε το όνομά σου.'
    if (step === 'signup' && password.length < MIN_PASSWORD)
      found.password = `Ο κωδικός θέλει τουλάχιστον ${MIN_PASSWORD} χαρακτήρες.`
    if (step === 'login' && !password)
      found.password = 'Γράψε τον κωδικό σου.'
    return found
  }

  function showServerError(error) {
    const found = {}
    const rest = []
    for (const [key, messages] of Object.entries(error.fields ?? {})) {
      if (VISIBLE[step].includes(key)) found[key] = messages.join(' ')
      else rest.push(...messages)
    }
    setErrors(found)
    const nothingShown = Object.keys(found).length === 0 && rest.length === 0
    setGeneralError(nothingShown ? error.message : rest.join(' '))
  }

  // Ο browser φεύγει για τη Google και γυρνάει στο /app/ όταν τελειώσει.
  function startGoogle() {
    setBusy(true)
    window.location.assign(googleLoginUrl(sharedComputer))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (busy) return
    if (step === 'google') return startGoogle()
    const found = validate()
    setErrors(found)
    setGeneralError('')
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      if (step === 'email') {
        const { exists, google } = await checkEmail(cleanEmail)
        goTo(google ? 'google' : exists ? 'login' : 'signup')
      } else if (step === 'login') {
        onSuccess(await login({ email: cleanEmail, password, sharedComputer }))
      } else {
        onSuccess(
          await register({ fullName: fullName.trim(), email: cleanEmail, password, sharedComputer }),
        )
      }
    } catch (error) {
      showServerError(error)
    } finally {
      setBusy(false)
    }
  }

  const fieldProps = (name) => ({
    id: name,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': `${name}-error`,
  })

  const errorText = (name) => (
    <p className="auth-error" id={`${name}-error`} role="alert">
      {errors[name]}
    </p>
  )

  return (
    <div className="auth">
      <main className="auth-card">
        <a className="auth-brand" href="/" aria-label="Stremma, αρχική σελίδα">
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20v-7" />
              <path d="M12 14c0-3.3 2.7-6 6-6h1v1c0 3.3-2.7 6-6 6h-1Z" />
              <path d="M12 16c0-2.8-2.2-5-5-5H6v1c0 2.8 2.2 5 5 5h1Z" />
            </svg>
          </span>
          Stremma
        </a>

        <h1>{TEXTS[step].title}</h1>
        <p className="auth-sub">
          {step === 'email' ? 'Κάνε σύνδεση ή εγγραφή με το email σου.' : cleanEmail}
        </p>

        {step === 'google' && (
          <p className="auth-info">
            Αυτός ο λογαριασμός φτιάχτηκε με Google. Συνδέσου με το ίδιο κουμπί.
          </p>
        )}

        {generalError && (
          <p className="auth-alert" role="alert">
            {generalError}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {step === 'email' ? (
            <div className="auth-field">
              <label htmlFor="email">Email</label>
              <input
                {...fieldProps('email')}
                type="email"
                autoComplete="username"
                maxLength={256}
                placeholder="onoma@example.gr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errorText('email')}
            </div>
          ) : (
            // Κρυφό, για να ξέρει ο password manager σε ποιο email ανήκει ο κωδικός.
            <input type="email" autoComplete="username" value={cleanEmail} readOnly hidden />
          )}

          {step === 'signup' && (
            <div className="auth-field">
              <label htmlFor="fullName">Όνομα</label>
              <input
                {...fieldProps('fullName')}
                autoComplete="name"
                autoFocus
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errorText('fullName')}
            </div>
          )}

          {(step === 'login' || step === 'signup') && (
            <div className="auth-field">
              <label htmlFor="password">Κωδικός</label>
              <div className="auth-password">
                <input
                  {...fieldProps('password')}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={step === 'signup' ? 'new-password' : 'current-password'}
                  autoFocus={step === 'login'}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Απόκρυψη' : 'Εμφάνιση'}
                </button>
              </div>
              {step === 'signup' && !errors.password && (
                <p className="auth-hint">Τουλάχιστον {MIN_PASSWORD} χαρακτήρες.</p>
              )}
              {errorText('password')}
            </div>
          )}

          <label className="auth-check">
            <input
              type="checkbox"
              checked={sharedComputer}
              onChange={(e) => setSharedComputer(e.target.checked)}
            />
            Βρίσκομαι σε κοινόχρηστο υπολογιστή
          </label>

          {step !== 'google' && (
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? 'Περίμενε…' : TEXTS[step].button}
            </button>
          )}
        </form>

        {step === 'email' && <p className="auth-divider">ή</p>}

        {(step === 'email' || step === 'google') && (
          <button type="button" className="auth-google" onClick={startGoogle} disabled={busy}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            Συνέχεια με Google
          </button>
        )}

        {step !== 'email' && (
          <button type="button" className="auth-back" onClick={() => goTo('email')} disabled={busy}>
            Άλλαξε email
          </button>
        )}
     
     <p className="auth-legal">
          Δες πώς προστατεύουμε τα δεδομένα σου στην{' '}
          <a href="/privacy/" target="_blank" rel="noopener">πολιτική απορρήτου</a>.
        </p>
        
      </main>
    </div>
  )
}

export default AuthCard