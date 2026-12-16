// Όλα τα εικονίδια της εφαρμογής σε ένα σημείο, τα ίδια με το πρωτότυπο.
// Χρήση: <Icon name="home" />. Το χρώμα το παίρνουν από το κείμενο γύρω τους (currentColor).
const PATHS = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M10 21v-6h4v6',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  map: 'M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13',
  chart: 'M3 3v18h18M7 16v-4M12 16V8M17 16v-7',
  plus: 'M12 5v14M5 12h14',
  right: 'm9 6 6 6-6 6',
  out: 'M7 17 17 7M8 7h9v9',
  in: 'M17 7 7 17M16 17H7V8',
  close: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  up: 'm5 12 7-7 7 7M12 5v14',
  down: 'm5 12 7 7 7-7M12 19V5',
  pie: 'M12 3v9l7.8 4.5A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 11H15z',
  flow: 'M3 17l5-6 4 3 4-6 5 4M3 21h18',
  calendar:
    'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM8 3v4M16 3v4M3 10h18M8 15l2.5 2.5L16 13',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
}

function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

export default Icon
