import { useSyncExternalStore } from 'react'

// Πολύ απλή πλοήγηση με το # της διεύθυνσης, π.χ. /app/#/moves = Κινήσεις.
// Δουλεύει το «Πίσω» του browser και δεν χρειάζεται βιβλιοθήκη.
const ROUTES = { '#/moves': 'moves', '#/fields': 'fields', '#/reports': 'reports' }

// Οτιδήποτε άγνωστο πηγαίνει στην Αρχική.
function currentRoute() {
  return ROUTES[window.location.hash] ?? 'home'
}

function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

// Επιστρέφει 'home', 'moves', 'fields' ή 'reports' και ξαναζωγραφίζει όταν αλλάξει το #.
export function useRoute() {
  return useSyncExternalStore(subscribe, currentRoute)
}
