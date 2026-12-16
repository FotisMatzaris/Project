import Icon from './Icon.jsx'

// Επικεφαλίδα κάρτας: χρωματιστό εικονίδιο, τίτλος, υπότιτλος και (προαιρετικά) κάτι δεξιά.
// tone = το χρώμα του εικονιδίου: income, expense, grape, wheat, warn ή neutral (βλ. Shared.css).
function CardHead({ icon, tone, title, subtitle, children }) {
  return (
    <div className="head">
      <span className={`head-ico tone-${tone}`}>
        <Icon name={icon} />
      </span>
      <div className="head-text">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

export default CardHead
