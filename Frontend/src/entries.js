// Ελληνικά ονόματα για τους κωδικούς κατηγοριών του backend (Backend/Models/Entry.cs).
export const CATEGORY_LABELS = {
  Income: {
    sale: 'Πώληση παραγωγής',
    subsidy: 'Επιδότηση',
    other: 'Άλλο έσοδο',
  },
  Expense: {
    fertilizer: 'Λιπάσματα',
    pesticide: 'Φυτοφάρμακα',
    fuel: 'Καύσιμα',
    labor: 'Εργατικά',
    utilities: 'Νερό / Ρεύμα',
    machinery: 'Μηχανήματα / Επισκευές',
    seeds: 'Σπόροι / Φυτά',
    other: 'Άλλο έξοδο',
  },
}

export const categoryLabel = (kind, code) => CATEGORY_LABELS[kind]?.[code] ?? code

// Ποσό σε ευρώ, ελληνικά: 1.234,50 €
export const eur = (n) =>
  n.toLocaleString('el-GR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 })

// Χωρίζει ένα ποσό για μεγάλη εμφάνιση: 2879.5 -> { main: '2.879', rest: ',50 €' }
// Το «main» γράφεται μεγάλο και το «rest» (λεπτά και €) μικρότερο, όπως στο πρωτότυπο.
export function splitEur(n) {
  const text = n.toLocaleString('el-GR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const cut = text.indexOf(',')
  return { main: text.slice(0, cut), rest: text.slice(cut) }
}

// Ημερομηνία "2026-12-10" -> "10 Δεκ 2026"
export const shortDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('el-GR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

// Ποσό χωρίς περιττά μηδενικά: 3000 -> «3.000 €», 120.5 -> «120,50 €»
export const eurShort = (n) =>
  n.toLocaleString('el-GR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })

// Το ίδιο με πρόσημο: «+3.000 €» / «−120,50 €»
export const eurSigned = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + eurShort(Math.abs(n))

// Επικεφαλίδα ημέρας: «Σήμερα · 15 Δεκ» ή «Πέμπτη · 10 Δεκ», με χρονιά όταν δεν είναι η φετινή.
export function dayLabel(iso) {
  const date = new Date(`${iso}T00:00:00`)
  const today = todayIso()
  const name = iso === today ? 'Σήμερα' : date.toLocaleDateString('el-GR', { weekday: 'long' })
  const sameYear = iso.slice(0, 4) === today.slice(0, 4)
  const day = date.toLocaleDateString('el-GR', {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
  })
  return `${name} · ${day}`
}

// Σύνολα εσόδων/εξόδων για μια λίστα καταχωρήσεων.
// Προσθέτουμε σε λεπτά (ακέραιους), γιατί στη JavaScript 0.1 + 0.2 = 0.30000000000000004.
export function totals(entries) {
  let income = 0
  let expense = 0
  for (const e of entries) {
    const cents = Math.round(e.amount * 100)
    if (e.kind === 'Income') income += cents
    else expense += cents
  }
  return { income: income / 100, expense: expense / 100, net: (income - expense) / 100 }
}

// Σημερινή ημερομηνία ως "2026-12-15", με την ώρα του υπολογιστή του χρήστη (όχι UTC).
export function todayIso() {
  const d = new Date()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

// Ίδια σειρά με το backend: πιο πρόσφατη ημερομηνία πρώτα, και μετά το πιο πρόσφατο id.
export const sortEntries = (list) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
