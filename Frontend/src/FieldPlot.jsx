import { cropColor } from './crops'
import { eurSigned } from './entries'

// Διακοσμητικά σχήματα χωραφιού. Όταν φτιάξουμε τον χάρτη, θα μπει το πραγματικό σχήμα.
const SHAPES = [
  '14,18 70,8 108,24 100,66 40,72 10,50',
  '10,14 106,10 112,60 62,70 16,64',
  '20,10 96,16 110,44 84,72 12,62',
]

// Το χωράφι «από ψηλά»: κουκκίδες για δέντρα, σειρές για αμπέλι, λεπτές γραμμές για τα υπόλοιπα.
function rowsOf(cropType) {
  if (/αμπ|σταφ/i.test(cropType)) return 'vines'
  if (/σιτ|κριθ|καλαμπ|βαμβ|μηδικ|τριφ/i.test(cropType)) return 'crops'
  return 'trees'
}

export function FieldPlot({ field }) {
  const id = `plot-${field.id}`
  const rows = rowsOf(field.cropType)
  const size = { trees: 12, vines: 9, crops: 7 }[rows]

  return (
    <div className="plot" style={{ '--c': cropColor(field.cropType) }}>
      <svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <pattern
          id={id}
          width={size}
          height={size}
          patternUnits="userSpaceOnUse"
          patternTransform={rows === 'vines' ? 'rotate(28)' : undefined}
        >
          {rows === 'trees' && <circle cx="6" cy="6" r="2.6" />}
          {rows === 'vines' && <path d="M0 0v9" strokeWidth="2.4" />}
          {rows === 'crops' && <path d="M0 0h7" strokeWidth="1.6" />}
        </pattern>
        <polygon points={SHAPES[field.id % SHAPES.length]} fill={`url(#${id})`} />
      </svg>
    </div>
  )
}

// Καθαρό αποτέλεσμα του χωραφιού και μπάρα «ανά στρέμμα».
// max = η μεγαλύτερη τιμή ανά στρέμμα από όλα τα χωράφια, ώστε οι μπάρες να συγκρίνονται.
export function FieldStats({ result, max }) {
  const { net, netPer, count } = result
  if (count === 0) return <p className="plot-empty">Καμία κίνηση τη χρονιά</p>

  return (
    <>
      <div className="plot-stats">
        <b className={net < 0 ? 'neg' : 'pos'}>{eurSigned(net)}</b>
        <span>{eurSigned(Math.round(netPer * 10) / 10)}/στρ.</span>
      </div>
      <div className="perstr">
        <i
          className={net < 0 ? 'is-loss' : undefined}
          style={{ width: `${max > 0 ? Math.max(4, (Math.abs(netPer) / max) * 100) : 0}%` }}
        />
      </div>
    </>
  )
}
