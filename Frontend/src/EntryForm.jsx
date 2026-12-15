import { useEffect, useRef, useState } from 'react'
import { createEntry, deleteEntry, updateEntry } from './api'
import { CATEGORY_LABELS, todayIso } from './entries'
import Icon from './Icon.jsx'
import './EntryForm.css'

// Αρχικές τιμές της φόρμας: κενή για νέα καταχώρηση, γεμάτη για επεξεργασία.
function initialForm(entry, kind) {
  if (!entry) {
    return { kind, amount: '', date: todayIso(), category: '', fieldId: '', note: '' }
  }
  return {
    kind: entry.kind,
    amount: String(entry.amount).replace('.', ','),
    date: entry.date,
    category: entry.category,
    fieldId: entry.fieldId === null ? '' : String(entry.fieldId),
    note: entry.note ?? '',
  }
}

// Παράθυρο «Νέα καταχώρηση» / «Επεξεργασία». Το App το εμφανίζει μόνο όταν χρειάζεται,
// οπότε κάθε φορά που ανοίγει ξεκινάει με καθαρές τιμές.
function EntryForm({ entry, kind = 'Expense', fields, onClose, onSaved, onDeleted }) {
  const dialog = useRef(null)
  const amountInput = useRef(null)
  const [form, setForm] = useState(() => initialForm(entry, kind))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const isEdit = Boolean(entry)

  // Το <dialog> του browser: ανοίγει «πάνω» από τη σελίδα, κλείνει με Esc και κρατάει το focus μέσα του.
  // Μετά βάζουμε τον κέρσορα στο ποσό, που είναι αυτό που γράφει πρώτα ο χρήστης.
  useEffect(() => {
    dialog.current?.showModal()
    amountInput.current?.focus()
  }, [])

  // Στη λίστα χωραφιών: τα ενεργά, και αν επεξεργαζόμαστε κίνηση αρχειοθετημένου χωραφιού, κι αυτό.
  const fieldOptions = fields.filter((f) => !f.archivedAt || f.id === entry?.fieldId)

  function change(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  // Αλλαγή έσοδο/έξοδο: οι κατηγορίες είναι διαφορετικές, οπότε η επιλεγμένη σβήνεται.
  function changeKind(kind) {
    setForm((prev) => ({ ...prev, kind, category: '' }))
  }

  function validate() {
    const found = {}
    const text = form.amount.trim()
    const amount = Number(text.replace(',', '.'))
    // Μόνο ψηφία, και προαιρετικά κόμμα/τελεία με 1–2 δεκαδικά: 120 / 120,5 / 120.50
    if (!/^\d+([.,]\d{1,2})?$/.test(text) || amount <= 0)
      found.amount = 'Γράψε ένα ποσό μεγαλύτερο από 0, με το πολύ 2 δεκαδικά.'
    if (!form.date) found.date = 'Διάλεξε ημερομηνία.'
    else if (form.date > todayIso()) found.date = 'Η ημερομηνία δεν μπορεί να είναι στο μέλλον.'
    if (!form.category) found.category = 'Διάλεξε κατηγορία.'
    return { found, amount }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    const { found, amount } = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload = {
      kind: form.kind,
      amount,
      date: form.date,
      category: form.category,
      fieldId: form.fieldId === '' ? null : Number(form.fieldId),
      note: form.note.trim() || null,
    }

    setBusy(true)
    try {
      const saved = isEdit ? await updateEntry(entry.id, payload) : await createEntry(payload)
      onSaved(saved)
    } catch (err) {
      // Αν το backend απάντησε με λάθη ανά πεδίο, τα δείχνουμε δίπλα στο σωστό πεδίο.
      const serverErrors = Object.fromEntries(
        Object.entries(err.fields ?? {}).map(([key, list]) => [key, list.join(' ')]),
      )
      setErrors(serverErrors)
      // Αν κανένα λάθος δεν αφορά πεδίο που φαίνεται (π.χ. σφάλμα δικτύου), δείχνουμε μήνυμα πάνω.
      const shown = ['amount', 'date', 'category', 'fieldId', 'note']
      if (!Object.keys(serverErrors).some((key) => shown.includes(key))) setMessage(err.message)
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Διαγραφή αυτής της καταχώρησης;')) return
    setBusy(true)
    setMessage('')
    try {
      await deleteEntry(entry.id)
      onDeleted(entry.id)
    } catch (err) {
      setMessage(err.message)
      setBusy(false)
    }
  }

  // Κλικ στο σκούρο φόντο γύρω από το παράθυρο = κλείσιμο.
  function handleBackdrop(e) {
    if (e.target === dialog.current) onClose()
  }

  const categories = Object.entries(CATEGORY_LABELS[form.kind])

  return (
    <dialog
      ref={dialog}
      className="entry-dialog"
      onClose={onClose}
      onClick={handleBackdrop}
      aria-labelledby="entry-title"
    >
      <form className="entry-form" onSubmit={handleSubmit} noValidate>
        <div className="entry-head">
          <h2 id="entry-title">{isEdit ? 'Επεξεργασία καταχώρησης' : 'Νέα καταχώρηση'}</h2>
          <button type="button" className="entry-close" onClick={onClose} aria-label="Κλείσιμο">
            <Icon name="close" />
          </button>
        </div>

        <div className="kind-switch" role="radiogroup" aria-label="Είδος">
          <button
            type="button"
            role="radio"
            aria-checked={form.kind === 'Expense'}
            className="kind-expense"
            onClick={() => changeKind('Expense')}
          >
            Έξοδο
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={form.kind === 'Income'}
            className="kind-income"
            onClick={() => changeKind('Income')}
          >
            Έσοδο
          </button>
        </div>

        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}

        <label className="entry-amount-field">
          Ποσό (€)
          <input
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            value={form.amount}
            onChange={change}
            placeholder="0,00"
            aria-invalid={Boolean(errors.amount)}
            ref={amountInput}
          />
          {errors.amount && <span className="field-error">{errors.amount}</span>}
        </label>

        <label>
          Ημερομηνία
          <input
            name="date"
            type="date"
            max={todayIso()}
            value={form.date}
            onChange={change}
            aria-invalid={Boolean(errors.date)}
          />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </label>

        {/* Κουμπάκια αντί για λίστα: βλέπεις όλες τις επιλογές και διαλέγεις με ένα πάτημα.
            Από κάτω είναι κανονικά radio, οπότε δουλεύουν και με το πληκτρολόγιο. */}
        <fieldset>
          <legend>Κατηγορία</legend>
          <div className="chips">
            {categories.map(([code, label]) => (
              <label key={code} className="chip">
                <input
                  type="radio"
                  name="category"
                  value={code}
                  checked={form.category === code}
                  onChange={change}
                />
                {label}
              </label>
            ))}
          </div>
          {errors.category && <span className="field-error">{errors.category}</span>}
        </fieldset>

        <fieldset>
          <legend>Χωράφι</legend>
          <div className="chips">
            <label className="chip">
              <input
                type="radio"
                name="fieldId"
                value=""
                checked={form.fieldId === ''}
                onChange={change}
              />
              Γενικό
            </label>
            {fieldOptions.map((f) => (
              <label key={f.id} className="chip">
                <input
                  type="radio"
                  name="fieldId"
                  value={f.id}
                  checked={form.fieldId === String(f.id)}
                  onChange={change}
                />
                {f.name}
                {f.archivedAt ? ' (αρχειοθετημένο)' : ''}
              </label>
            ))}
          </div>
          {errors.fieldId && <span className="field-error">{errors.fieldId}</span>}
        </fieldset>

        <label>
          <span>
            Σημείωση <span className="optional">(προαιρετικό)</span>
          </span>
          <input
            name="note"
            maxLength={200}
            value={form.note}
            onChange={change}
            placeholder="π.χ. NPK 20-20-20, 5 σακιά"
          />
          {errors.note && <span className="field-error">{errors.note}</span>}
        </label>

        <div className="entry-actions">
          {isEdit && (
            <button type="button" className="danger" onClick={handleDelete} disabled={busy}>
              Διαγραφή
            </button>
          )}
          <button type="button" className="secondary" onClick={onClose} disabled={busy}>
            Ακύρωση
          </button>
          <button type="submit" disabled={busy}>
            {busy ? 'Αποθήκευση…' : 'Αποθήκευση'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

export default EntryForm
