import { cropColor, num } from './crops'
import './AppShell.css'

function Logo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20v-7" />
      <path d="M12 14c0-3.3 2.7-6 6-6h1v1c0 3.3-2.7 6-6 6h-1Z" />
      <path d="M12 16c0-2.8-2.2-5-5-5H6v1c0 2.8 2.2 5 5 5h1Z" />
    </svg>
  )
}

function MapIcon() {
  return (
    <svg className="shell-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </svg>
  )
}

// Ο «σκελετός» της εφαρμογής: πράσινη πλαϊνή μπάρα (υπολογιστής) ή πράσινη μπάρα επάνω (κινητό),
// και δεξιά/κάτω το περιεχόμενο της σελίδας (children).
function AppShell({ user, onLogout, fields, onNewField, children }) {
  const total = fields.reduce((sum, f) => sum + f.sizeInStremmata, 0)

  return (
    <div className="shell">
      <aside className="shell-side">
        <a className="shell-brand" href="/" aria-label="Stremma, αρχική σελίδα">
          <span className="shell-mark">
            <Logo />
          </span>
          Stremma
        </a>

        <nav className="shell-nav" aria-label="Κύριο μενού">
          <a className="shell-link" href="/app/" aria-current="page">
            <MapIcon />
            Χωράφια
          </a>
        </nav>

        <button type="button" className="shell-cta" onClick={onNewField}>
          + Νέο χωράφι
        </button>

        {fields.length > 0 && (
          <div className="shell-fields">
            <span className="shell-eyebrow">Τα χωράφια μου</span>
            <ul>
              {fields.map((f) => (
                <li key={f.id}>
                  <i style={{ '--c': cropColor(f.cropType) }} />
                  <span>{f.name}</span>
                  <b>{num(f.sizeInStremmata)}</b>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="shell-farm">
          <span className="shell-eyebrow">Η εκμετάλλευση</span>
          <b>
            {fields.length} {fields.length === 1 ? 'χωράφι' : 'χωράφια'} · {num(total)} στρ.
          </b>
          {total > 0 && (
            <div className="shell-bar" role="img" aria-label="Πόση έκταση πιάνει κάθε χωράφι">
              {fields.map((f) => (
                <i
                  key={f.id}
                  style={{
                    width: `${(f.sizeInStremmata / total) * 100}%`,
                    background: cropColor(f.cropType),
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="shell-user">
          <span className="shell-avatar" aria-hidden="true">
            {user.fullName.trim().charAt(0).toUpperCase()}
          </span>
          <span className="shell-name">{user.fullName}</span>
          <button type="button" className="shell-logout" onClick={onLogout}>
            Αποσύνδεση
          </button>
        </div>

        <svg
          className="shell-rows"
          viewBox="0 0 260 220"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          <path d="M-20 230C40 160 120 120 280 100M-20 230C50 170 130 136 280 120M-20 230C60 180 140 152 280 140M-20 230C70 190 150 168 280 160M-20 230C80 200 160 184 280 180M-20 230C90 210 170 200 280 200" />
        </svg>
      </aside>

      <div className="shell-main">{children}</div>
    </div>
  )
}

export default AppShell
