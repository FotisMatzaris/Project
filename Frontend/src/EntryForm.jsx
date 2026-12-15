import { useEffect, useRef, useState } from 'react'
import { createEntry, deleteEntry, updateEntry } from './api'
import { CATEGORY_LABELS, todayIso } from './entries'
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
            ×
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

        <div className="entry-row">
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

          <label>
            Κατηγορία
            <select
              name="category"
              value={form.category}
              onChange={change}
              aria-invalid={Boolean(errors.category)}
            >
              <option value="">Διάλεξε…</option>
              {categories.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
            {errors.category && <span className="field-error">{errors.category}</span>}
          </label>
        </div>

        <label>
          Χωράφι
          <select
            name="fieldId"
            value={form.fieldId}
            onChange={change}
            aria-invalid={Boolean(errors.fieldId)}
          >
            <option value="">Γενικό (όλη η εκμετάλλευση)</option>
            {fieldOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
                {f.archivedAt ? ' (αρχειοθετημένο)' : ''}
              </option>
            ))}
          </select>
          {errors.fieldId && <span className="field-error">{errors.fieldId}</span>}
        </label>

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