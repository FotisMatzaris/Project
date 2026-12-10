// Δορυφορικός χάρτης του landing.
// Φορτώνεται μόνος του όταν ο επισκέπτης φτάσει κοντά στον χάρτη (δες index.html).
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Χωράφια-παράδειγμα στον κάμπο της Πέλλας (τυχαία, όχι πραγματικοί ιδιοκτήτες).
const FIELDS = [
  {
    name: 'Ελιές Ποτάμι', crop: 'Ελιά', fill: '#3d9a3f', stroke: '#a7e3a0',
    points: [[40.742344, 22.469326], [40.741978, 22.470227], [40.740757, 22.46936], [40.741123, 22.468459]],
  },
  {
    name: 'Αμπέλι Ποτάμι', crop: 'Σταφύλι', fill: '#8e4a9e', stroke: '#e0b3ec',
    points: [[40.741978, 22.470227], [40.741566, 22.471241], [40.740346, 22.470374], [40.740757, 22.46936]],
  },
  {
    name: 'Σιτάρι Ποτάμι', crop: 'Σιτάρι', fill: '#8a6d1c', stroke: '#e8cf7a',
    points: [[40.741566, 22.471241], [40.74088, 22.472931], [40.739659, 22.472064], [40.740346, 22.470374]],
  },
]

// Εμβαδόν πολυγώνου σε τετραγωνικά μέτρα, πάνω στη σφαίρα της Γης
// (ίδιος τύπος με το Leaflet.draw). 1 στρέμμα = 1.000 m².
function areaM2(points) {
  const R = 6378137
  const rad = d => (d * Math.PI) / 180
  let sum = 0
  for (let i = 0; i < points.length; i++) {
    const [lat1, lng1] = points[i]
    const [lat2, lng2] = points[(i + 1) % points.length]
    sum += rad(lng2 - lng1) * (2 + Math.sin(rad(lat1)) + Math.sin(rad(lat2)))
  }
  return Math.abs((sum * R * R) / 2)
}

const fmt = n => n.toLocaleString('el-GR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function mountFarmMap(container) {
  const map = L.map(container, {
    scrollWheelZoom: false,          // να μην «κλέβει» το scroll της σελίδας
    dragging: !L.Browser.mobile,     // στο κινητό το δάχτυλο κάνει scroll τη σελίδα
    attributionControl: true,
    zoomSnap: 0.25,                  // πιο «σφιχτό» zoom γύρω από τα χωράφια
  })
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    attribution: 'Εικόνα © Esri, Maxar, Earthstar Geographics',
  }).addTo(map)

  const group = L.featureGroup().addTo(map)
  FIELDS.forEach(f => {
    const stremmata = areaM2(f.points) / 1000
    L.polygon(f.points, { color: f.stroke, weight: 1.5, fillColor: f.fill, fillOpacity: 0.55 })
      .bindTooltip(`<strong>${f.name}</strong><span>${fmt(stremmata)} στρ. · ${f.crop}</span>`, {
        permanent: true, direction: 'center', className: 'farm-tip',
      })
      .addTo(group)
  })

  map.fitBounds(group.getBounds(), { padding: [12, 12] })

  // Ετικέτες ανάλογα με το zoom: μικραίνουν όταν απομακρύνεσαι
  // και κρύβονται όταν τα χωράφια γίνουν πολύ μικρά για να διαβαστούν.
  const startZoom = map.getZoom()
  const updateLabels = () => {
    const scale = Math.min(1.2, Math.pow(2, (map.getZoom() - startZoom) * 0.6))
    container.style.setProperty('--tip-scale', scale.toFixed(2))
    container.classList.toggle('tips-hidden', scale < 0.5)
  }
  map.on('zoomend', updateLabels)
  updateLabels()

  return map
}