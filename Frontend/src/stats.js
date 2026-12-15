import { totals } from './entries'

// Υπολογισμοί πάνω στις καταχωρήσεις. Μόνο καθαρές συναρτήσεις: ίδια είσοδος, ίδιο αποτέλεσμα.
//
// Η «περίοδος» είναι κείμενο: '2026-12' = ένας μήνας, '2026' = όλη η χρονιά.
// Οι ημερομηνίες είναι '2026-12-15', οπότε «ανήκει στην περίοδο» = «αρχίζει με την περίοδο».
export const inPeriod = (entries, period) => entries.filter((e) => e.date.startsWith(`${period}-`))

export const isMonth = (period) => period.length === 7
export const yearOf = (period) => period.slice(0, 4)

// Τα ονόματα γράφονται εδώ, γιατί ο browser δίνει τους μήνες στη γενική («Δεκεμβρίου»).
const MONTHS =
  'Ιανουάριος Φεβρουάριος Μάρτιος Απρίλιος Μάιος Ιούνιος Ιούλιος Αύγουστος Σεπτέμβριος Οκτώβριος Νοέμβριος Δεκέμβριος'.split(
    ' ',
  )
const SHORT_MONTHS = 'Ιαν Φεβ Μάρ Απρ Μάι Ιούν Ιούλ Αύγ Σεπ Οκτ Νοέ Δεκ'.split(' ')

const monthIndex = (period) => Number(period.slice(5)) - 1
const longMonth = (period) => MONTHS[monthIndex(period)]

// «Δεκέμβριος 2026» ή «Όλο το 2026»
export const periodLabel = (period) =>
  isMonth(period) ? `${longMonth(period)} ${yearOf(period)}` : `Όλο το ${period}`

// «Δεκέμβριος» ή «2026»
export const periodShort = (period) => (isMonth(period) ? longMonth(period) : period)

// «τον Νοέμβριο» ή «το 2025», για προτάσεις όπως «από τον Νοέμβριο»
export const periodAccusative = (period) =>
  isMonth(period) ? `τον ${longMonth(period).replace(/ς$/, '')}` : `το ${period}`

// Μετακίνηση κατά n μήνες: ('2026-01', -1) -> '2025-12'
function addMonths(month, n) {
  const [year, m] = month.split('-').map(Number)
  const index = year * 12 + (m - 1) + n
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

export const previousPeriod = (period) =>
  isMonth(period) ? addMonths(period, -1) : String(Number(period) - 1)

// Οι επιλογές του μενού περιόδου: οι μήνες που έχουν καταχωρήσεις, ο τωρινός και ο επιλεγμένος.
export function periodOptions(entries, selected, today) {
  const months = new Set(entries.map((e) => e.date.slice(0, 7)))
  months.add(today.slice(0, 7))
  if (isMonth(selected)) months.add(selected)
  const years = new Set([...months].map(yearOf))
  years.add(yearOf(selected))
  return [...years]
    .sort()
    .reverse()
    .map((year) => ({
      year,
      months: [...months]
        .filter((m) => yearOf(m) === year)
        .sort()
        .reverse(),
    }))
}

// Έσοδα και έξοδα για 6 συνεχόμενους μήνες, μέχρι και τον μήνα της περιόδου.
// Για ολόκληρη χρονιά: μέχρι τον τωρινό μήνα (φετινή) ή τον Δεκέμβριο (παλιότερη).
export function lastSixMonths(entries, period, today) {
  let end = period
  if (!isMonth(period)) end = period === yearOf(today) ? today.slice(0, 7) : `${period}-12`
  return [-5, -4, -3, -2, -1, 0].map((n) => {
    const month = addMonths(end, n)
    return { month, label: SHORT_MONTHS[monthIndex(month)], ...totals(inPeriod(entries, month)) }
  })
}

// Έξοδα ανά κατηγορία, από το μεγαλύτερο στο μικρότερο: [['fertilizer', 120.5], ...]
export function expensesByCategory(entries) {
  const codes = [...new Set(entries.filter((e) => e.kind === 'Expense').map((e) => e.category))]
  return codes
    .map((code) => [
      code,
      totals(entries.filter((e) => e.kind === 'Expense' && e.category === code)).expense,
    ])
    .sort((a, b) => b[1] - a[1])
}

// Για κάθε χωράφι: έσοδα, έξοδα, καθαρό, και τα ίδια ανά στρέμμα.
export function fieldResults(fields, entries) {
  return fields.map((field) => {
    const own = entries.filter((e) => e.fieldId === field.id)
    const sums = totals(own)
    const size = field.sizeInStremmata
    return {
      field,
      ...sums,
      count: own.length,
      netPer: size > 0 ? sums.net / size : 0,
      costPer: size > 0 ? sums.expense / size : 0,
    }
  })
}

// Η μεγαλύτερη τιμή «καθαρό ανά στρέμμα», για να συγκρίνονται οι μπάρες των χωραφιών.
export const maxPerStremma = (results) => Math.max(0, ...results.map((r) => Math.abs(r.netPer)))
