import { todayIso } from './entries'

// Πόσες μέρες μένουν μέχρι την προθεσμία: 0 = σήμερα, αρνητικό = έχει περάσει.
// Και οι δύο ημερομηνίες διαβάζονται ως UTC, ώστε η αλλαγή ώρας να μη χαλάει τη διαίρεση.
const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(todayIso())) / 86400000)

// Κείμενο και χρώμα για το κουμπάκι της προθεσμίας.
// late = άργησε (κόκκινο), soon = μέσα στην εβδομάδα (κίτρινο), κενό = αργότερα (γκρι).
export function dueInfo(iso) {
  const days = daysUntil(iso)
  if (days < -1) return { text: `άργησε ${-days} μέρες`, tone: 'late' }
  if (days === -1) return { text: 'ήταν για χθες', tone: 'late' }
  if (days === 0) return { text: 'σήμερα', tone: 'soon' }
  if (days === 1) return { text: 'αύριο', tone: 'soon' }
  if (days <= 7) return { text: `σε ${days} μέρες`, tone: 'soon' }
  const sameYear = iso.slice(0, 4) === todayIso().slice(0, 4)
  const text = new Date(`${iso}T00:00:00`).toLocaleDateString('el-GR', {
    day: 'numeric',
    month: 'short',
    year: sameYear ? undefined : 'numeric',
  })
  return { text, tone: '' }
}

// Πρώτα όσες λήγουν νωρίτερα, στο τέλος όσες δεν έχουν προθεσμία.
export const sortTasks = (list) =>
  [...list].sort(
    (a, b) => (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31') || a.id - b.id,
  )
