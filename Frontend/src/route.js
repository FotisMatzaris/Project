import { useSyncExternalStore } from 'react'

// Πολύ απλή πλοήγηση με το # της διεύθυνσης: /app/#/ = Αρχική, /app/#/fields = Χωράφια.
// Δουλεύει το «Πίσω» του browser και δεν χρειάζεται βιβλιοθήκη.
function currentRoute() {
  return window.location.hash === '#/fields' ? 'fields' : 'home'
}

function subscribe(callback) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

// Επιστρέφει 'home' ή 'fields' και ξαναζωγραφίζει τη σελίδα όταν αλλάξει το #.
export function useRoute() {
  return useSyncExternalStore(subscribe, currentRoute)
}