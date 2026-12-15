import { useEffect } from 'react'
import { cropColor, num } from './crops'
import { todayIso } from './entries'
import Icon from './Icon.jsx'
import { periodLabel, periodOptions } from './stats'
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

// Οι σελίδες της εφαρμογής: όνομα διαδρομής, διεύθυνση, εικονίδιο, κείμενο.
const LINKS = [
  ['home', '#/', 'home', 'Αρχική'],
  ['moves', '#/moves', 'list', 'Κινήσεις'],
  ['fields', '#/fields', 'map', 'Χωράφια'],
  ['reports', '#/reports', 'chart', 'Αναφορές'],
]

// aria-current="page" σημαίνει «εδώ είσαι τώρα» (το διαβάζουν και οι αναγνώστες οθόνης).
function NavLinks({ links, route }) {
  return links.map(([name, href, icon, label]) => (
    <a
      key={name}
      className="shell-link"
      href={href}
      aria-current={route === name ? 'page' : undefined}
    >
      <Icon name={icon} />
      {label}
    </a>
  ))
}

// Μενού περιόδου: οι μήνες που έχουν κινήσεις και ολόκληρες χρονιές.
function PeriodSelect({ entries, period, onPeriod }) {
  return (
    <select
      className="shell-period"
      aria-label="Περίοδος"
      value={period}
      onChange={(e) => onPeriod(e.target.value)}
    >
      {periodOptions(entries, period, todayIso()).map(({ year, months }) => (
        <optgroup key={year} label={year}>
          <option value={year}>{periodLabel(year)}</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {periodLabel(m)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

// Ο «σκελετός» της εφαρμογής: πράσινη πλαϊνή μπάρα (υπολογιστής) ή πράσινη μπάρα επάνω (κινητό),
// και δεξιά/κάτω το περιεχόμενο της σελίδας (children).
function AppShell({
  user,
  onLogout,
  fields,
  route,
  entries,
  period,
  onPeriod,
  onNewEntry,
  children,
}) {
  // Όταν αλλάζεις σελίδα, η νέα σελίδα ξεκινάει από την κορυφή.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])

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
          <NavLinks links={LINKS} route={route} />
        </nav>

        <button type="button" className="shell-cta" onClick={onNewEntry}>
          <Icon name="plus" />
          Νέα καταχώρηση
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

      <div className="shell-main">
        <div className="shell-top">
          <PeriodSelect entries={entries} period={period} onPeriod={onPeriod} />
        </div>
        {children}
      </div>

      {/* Στο κινητό το μενού είναι μια μπάρα στο κάτω μέρος της οθόνης. */}
      <nav className="shell-tabbar" aria-label="Κύριο μενού">
        <NavLinks links={LINKS.slice(0, 2)} route={route} />
        <button
          type="button"
          className="shell-fab"
          onClick={onNewEntry}
          aria-label="Νέα καταχώρηση"
        >
          <Icon name="plus" />
        </button>
        <NavLinks links={LINKS.slice(2)} route={route} />
      </nav>
    </div>
  )
}

export default AppShell
