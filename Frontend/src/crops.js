// Χρώματα καλλιεργειών, κοινά για την πλαϊνή μπάρα και τις κάρτες χωραφιών.
const CROP_COLORS = {
  ελιά: 'oklch(78% 0.13 135)',
  ελιές: 'oklch(78% 0.13 135)',
  αμπέλι: 'oklch(76% 0.1 320)',
  σταφύλι: 'oklch(76% 0.1 320)',
  σιτάρι: 'oklch(84% 0.12 85)',
}
const FALLBACK_HUES = [150, 200, 25, 260, 60]

// Αν δεν γνωρίζουμε την καλλιέργεια, παίρνει ένα σταθερό χρώμα από τα γράμματα του ονόματός της.
export function cropColor(cropType) {
  const key = cropType.trim().toLowerCase()
  if (CROP_COLORS[key]) return CROP_COLORS[key]
  let sum = 0
  for (const ch of key) sum += ch.codePointAt(0)
  return `oklch(80% 0.11 ${FALLBACK_HUES[sum % FALLBACK_HUES.length]})`
}

// Αριθμός στα ελληνικά, με το πολύ ένα δεκαδικό: 13,3
export const num = (n) => n.toLocaleString('el-GR', { maximumFractionDigits: 1 })
