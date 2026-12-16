// Επιλογή χωραφιού με κουμπάκια. Κοινή για τη φόρμα καταχώρησης και τη φόρμα εργασίας.
// value = το id ως κείμενο, ή '' για «Γενικό». currentId = το χωράφι που είχε ήδη αποθηκευτεί.
function FieldChips({ fields, value, currentId, onChange, error }) {
  // Τα ενεργά χωράφια, και το τωρινό ακόμα κι αν έχει αρχειοθετηθεί.
  const options = fields.filter((f) => !f.archivedAt || f.id === currentId)

  return (
    <fieldset>
      <legend>Χωράφι</legend>
      <div className="chips">
        <label className="chip">
          <input type="radio" name="fieldId" value="" checked={value === ''} onChange={onChange} />
          Γενικό
        </label>
        {options.map((f) => (
          <label key={f.id} className="chip">
            <input
              type="radio"
              name="fieldId"
              value={f.id}
              checked={value === String(f.id)}
              onChange={onChange}
            />
            {f.name}
            {f.archivedAt ? ' (αρχειοθετημένο)' : ''}
          </label>
        ))}
      </div>
      {error && <span className="field-error">{error}</span>}
    </fieldset>
  )
}

export default FieldChips
