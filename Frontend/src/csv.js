import { categoryLabel } from './entries'

// Ένα κελί του αρχείου. Δύο προφυλάξεις:
// 1. Αν το κείμενο αρχίζει με = + - @, το Excel θα το έτρεχε σαν τύπο. Η απόστροφος το κρατάει κείμενο.
// 2. Μέσα σε εισαγωγικά, ώστε ένα ; ή μια αλλαγή γραμμής στη σημείωση να μη χαλάει τις στήλες.
function cell(text) {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

// Κείμενο CSV με ελληνικές συνήθειες: στήλες με ; και δεκαδικά με κόμμα, όπως τα περιμένει το ελληνικό Excel.
export function toCsv(entries, fields) {
  const header = ['Ημερομηνία', 'Είδος', 'Κατηγορία', 'Χωράφι', 'Ποσό', 'Σημείωση'].map(cell)
  const rows = entries.map((e) => [
    e.date.split('-').reverse().join('/'),
    cell(e.kind === 'Income' ? 'Έσοδο' : 'Έξοδο'),
    cell(categoryLabel(e.kind, e.category)),
    cell(fields.find((f) => f.id === e.fieldId)?.name ?? 'Γενικό'),
    e.amount.toFixed(2).replace('.', ','),
    cell(e.note ?? ''),
  ])
  return [header, ...rows].map((row) => row.join(';')).join('\r\n')
}

// Φτιάχνει το αρχείο μέσα στον browser και το κατεβάζει. Δεν στέλνεται τίποτα πουθενά.
export function downloadCsv(entries, fields, year) {
  // Το \uFEFF στην αρχή λέει στο Excel ότι το αρχείο είναι UTF-8, αλλιώς τα ελληνικά βγαίνουν λάθος.
  const blob = new Blob(['\uFEFF' + toCsv(entries, fields)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stremma-${year}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
