import { useEffect, useRef, useState } from 'react'
import { createTask, deleteTask, updateTask } from './api'
import FieldChips from './FieldChips.jsx'
import Icon from './Icon.jsx'
import './EntryForm.css'

// Αρχικές τιμές: κενή φόρμα για νέα εργασία, γεμάτη για επεξεργασία.
function initialForm(task, fields) {
  // Αν το χωράφι έχει διαγραφεί στο μεταξύ, η εργασία είναι πια «Γενική».
  const fieldExists = fields.some((f) => f.id === task?.fieldId)
  return {
    title: task?.title ?? '',
    dueDate: task?.dueDate ?? '',
    fieldId: fieldExists ? String(task.fieldId) : '',
  }
}

// Παράθυρο «Νέα εργασία» / «Επεξεργασία εργασίας». Ίδια εμφάνιση με τη φόρμα καταχώρησης (EntryForm.css).
function TaskForm({ task, fields, onClose, onSaved, onDeleted }) {
  const dialog = useRef(null)
  const titleInput = useRef(null)
  const [form, setForm] = useState(() => initialForm(task, fields))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const isEdit = Boolean(task)

  useEffect(() => {
    dialog.current?.showModal()
    titleInput.current?.focus()
  }, [])

  function change(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')
    const title = form.title.trim()
    if (!title) {
      setErrors({ title: 'Γράψε τι πρέπει να γίνει.' })
      return
    }
    setErrors({})

    const payload = {
      title,
      dueDate: form.dueDate || null,
      fieldId: form.fieldId === '' ? null : Number(form.fieldId),
    }

    setBusy(true)
    try {
      onSaved(isEdit ? await updateTask(task.id, payload) : await createTask(payload))
    } catch (err) {
      // Λάθη ανά πεδίο από το backend: δίπλα στο πεδίο. Όλα τα άλλα (π.χ. δίκτυο): μήνυμα πάνω.
      const serverErrors = Object.fromEntries(
        Object.entries(err.fields ?? {}).map(([key, list]) => [key, list.join(' ')]),
      )
      setErrors(serverErrors)
      if (!['title', 'dueDate', 'fieldId'].some((key) => serverErrors[key])) setMessage(err.message)
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm('Διαγραφή αυτής της εργασίας;')) return
    setBusy(true)
    setMessage('')
    try {
      await deleteTask(task.id)
      onDeleted(task.id)
    } catch (err) {
      setMessage(err.message)
      setBusy(false)
    }
  }

  // Κλικ στο σκούρο φόντο γύρω από το παράθυρο = κλείσιμο.
  function handleBackdrop(e) {
    if (e.target === dialog.current) onClose()
  }

  return (
    <dialog
      ref={dialog}
      className="entry-dialog"
      onClose={onClose}
      onClick={handleBackdrop}
      aria-labelledby="task-title"
    >
      <form className="entry-form" onSubmit={handleSubmit} noValidate>
        <div className="entry-head">
          <h2 id="task-title">{isEdit ? 'Επεξεργασία εργασίας' : 'Νέα εργασία'}</h2>
          <button type="button" className="entry-close" onClick={onClose} aria-label="Κλείσιμο">
            <Icon name="close" />
          </button>
        </div>

        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}

        <label>
          Τι πρέπει να γίνει
          <input
            name="title"
            maxLength={100}
            autoComplete="off"
            value={form.title}
            onChange={change}
            placeholder="π.χ. Δεύτερος ψεκασμός δάκου"
            aria-invalid={Boolean(errors.title)}
            ref={titleInput}
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </label>

        <label>
          <span>
            Μέχρι πότε <span className="optional">(προαιρετικό)</span>
          </span>
          <input
            name="dueDate"
            type="date"
            value={form.dueDate}
            onChange={change}
            aria-invalid={Boolean(errors.dueDate)}
          />
          {errors.dueDate && <span className="field-error">{errors.dueDate}</span>}
        </label>

        <FieldChips
          fields={fields}
          value={form.fieldId}
          currentId={task?.fieldId}
          onChange={change}
          error={errors.fieldId}
        />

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

export default TaskForm
