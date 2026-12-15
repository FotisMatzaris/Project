import { categoryLabel, dayLabel, eurSigned } from './entries'
import Icon from './Icon.jsx'

// Λίστα κινήσεων χωρισμένη ανά ημέρα. Τη χρησιμοποιούν η Αρχική και οι Κινήσεις.
// Κάθε γραμμή είναι κουμπί που ανοίγει την επεξεργασία.
function EntryList({ entries, fields, onEdit }) {
  const fieldName = (id) => fields.find((f) => f.id === id)?.name ?? 'Γενικό'
  const days = [...new Set(entries.map((e) => e.date))] // οι καταχωρήσεις έρχονται ήδη ταξινομημένες

  return days.map((day) => (
    <section key={day} className="day-group">
      <h3 className="day">{dayLabel(day)}</h3>
      <ul>
        {entries
          .filter((e) => e.date === day)
          .map((e) => {
            const isIncome = e.kind === 'Income'
            return (
              <li key={e.id}>
                <button type="button" className="move" onClick={() => onEdit(e)}>
                  <span className={`move-ico tone-${isIncome ? 'income' : 'expense'}`}>
                    <Icon name={isIncome ? 'in' : 'out'} />
                  </span>
                  <span className="move-text">
                    <strong>{categoryLabel(e.kind, e.category)}</strong>
                    <span>
                      {fieldName(e.fieldId)}
                      {e.note && ` · ${e.note}`}
                    </span>
                  </span>
                  <b className={isIncome ? 'pos' : 'neg'}>
                    {eurSigned(isIncome ? e.amount : -e.amount)}
                  </b>
                </button>
              </li>
            )
          })}
      </ul>
    </section>
  ))
}

export default EntryList
