import { useState } from 'react'
import { archiveField, createField, deleteField, restoreField, updateField } from './api'
import { cropColor, num } from './crops'
import { FieldPlot, FieldStats } from './FieldPlot.jsx'
import { fieldResults, inPeriod, maxPerStremma, yearOf } from './stats'

const EMPTY_FORM = { name: '', cropType: '', sizeInStremmata: '' }

// Σελίδα «Τα χωράφια μου». Τα χωράφια τα φορτώνει το App και τα δίνει εδώ (allFields, setFields),
// ώστε να τα βλέπουν ταυτόχρονα η πλαϊνή μπάρα και η Αρχική.
function FieldsPage({ fields: allFields, setFields, entries, period, loading }) {
  const fields = allFields.filter((f) => !f.archivedAt) // ενεργά
  const archived = allFields.filter((f) => f.archivedAt)
  // Πόσες καταχωρήσεις έχει κάθε χωράφι. Χωράφι με καταχωρήσεις δεν σβήνεται, αρχειοθετείται.
  const entryCount = (id) => entries.filter((e) => e.fieldId === id).length
  // Καθαρό αποτέλεσμα κάθε χωραφιού για τη χρονιά που είναι επιλεγμένη επάνω.
  const results = fieldResults(fields, inPeriod(entries, yearOf(period)))
  const maxPer = maxPerStremma(results)

  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const totalStremmata = fields.reduce((sum, f) => sum + f.sizeInStremmata, 0)
  // Πόσες διαφορετικές καλλιέργειες (χωρίς να μετράμε «Ελιά» και «ελιά» για δύο)
  const cropCount = new Set(fields.map((f) => f.cropType.trim().toLowerCase())).size

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const payload = {
      name: form.name.trim(),
      cropType: form.cropType.trim(),
      sizeInStremmata: Number(String(form.sizeInStremmata).replace(',', '.')),
    }

    if (!payload.name || !payload.cropType) {
      setError('Συμπλήρωσε όνομα και τύπο καλλιέργειας.')
      return
    }
    if (!Number.isFinite(payload.sizeInStremmata) || payload.sizeInStremmata <= 0) {
      setError('Τα στρέμματα πρέπει να είναι αριθμός μεγαλύτερος από 0.')
      return
    }

    setSaving(true)
    try {
      if (editingId === null) {
        const created = await createField(payload)
        setFields((prev) => [...prev, created])
      } else {
        const updated = await updateField(editingId, payload)
        setFields((prev) => prev.map((f) => (f.id === editingId ? updated : f)))
      }
      resetForm()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(field) {
    setError('')
    setEditingId(field.id)
    setForm({
      name: field.name,
      cropType: field.cropType,
      sizeInStremmata: String(field.sizeInStremmata),
    })
  }

  // Αρχειοθέτηση: το χωράφι φεύγει από τη λίστα, αλλά τα έσοδα/έξοδά του μένουν για τις αναφορές.
  async function handleArchive(field) {
    const question = `Αρχειοθέτηση του «${field.name}»;\n\nΘα φύγει από τη λίστα, αλλά τα έσοδα και τα έξοδά του μένουν. Μπορείς να το επαναφέρεις όποτε θέλεις.`
    if (!window.confirm(question)) return
    setError('')
    try {
      const updated = await archiveField(field.id)
      setFields((prev) => prev.map((f) => (f.id === field.id ? updated : f)))
      if (editingId === field.id) resetForm()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleRestore(field) {
    setError('')
    try {
      const updated = await restoreField(field.id)
      setFields((prev) => prev.map((f) => (f.id === field.id ? updated : f)))
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(field) {
    if (!window.confirm(`Διαγραφή του χωραφιού «${field.name}»;`)) return
    setError('')
    try {
      await deleteField(field.id)
      setFields((prev) => prev.filter((f) => f.id !== field.id))
      if (editingId === field.id) resetForm()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="page">
      <header className="page-band">
        <div>
          <span className="eyebrow">Η εκμετάλλευσή μου</span>
          <h1>Τα χωράφια μου</h1>
          <p>Όλα τα κτήματά σου σε ένα μέρος.</p>
        </div>
        <dl className="band-stats">
          <div>
            <dt>Χωράφια</dt>
            <dd>{fields.length}</dd>
          </div>
          <div>
            <dt>Στρέμματα</dt>
            <dd>{num(totalStremmata)}</dd>
          </div>
          <div>
            <dt>Καλλιέργειες</dt>
            <dd>{cropCount}</dd>
          </div>
        </dl>
        <svg
          className="band-rows"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 160C150 120 300 190 600 120M0 180C160 140 310 205 600 140M0 200C170 160 320 220 600 160" />
        </svg>
      </header>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <div className="page-grid">
        <form className="card form" onSubmit={handleSubmit}>
          <div className="card-head">
            <span className="head-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 21v-9M12 12c0-4 3-7 7-7h1v1c0 4-3 7-7 7h-1zM12 15c0-3-2-5-5-5H6v1c0 3 2 5 5 5h1z" />
              </svg>
            </span>
            <div>
              <h2>{editingId === null ? 'Νέο χωράφι' : 'Επεξεργασία χωραφιού'}</h2>
              <p>
                {editingId === null
                  ? 'Πρόσθεσε ένα κτήμα στη λίστα σου.'
                  : 'Άλλαξε ό,τι χρειάζεται και αποθήκευσε.'}
              </p>
            </div>
          </div>

          <label>
            Όνομα / τοποθεσία
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              maxLength={100}
              placeholder="π.χ. Χωράφι Νάουσα"
            />
          </label>

          <label>
            Καλλιέργεια
            <input
              name="cropType"
              value={form.cropType}
              onChange={handleChange}
              maxLength={100}
              placeholder="π.χ. Ροδάκινα"
            />
          </label>

          <label>
            Στρέμματα
            <input
              name="sizeInStremmata"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={form.sizeInStremmata}
              onChange={handleChange}
              placeholder="π.χ. 12.5"
            />
          </label>

          <div className="actions">
            <button type="submit" disabled={saving}>
              {saving ? 'Αποθήκευση…' : editingId === null ? 'Προσθήκη' : 'Αποθήκευση αλλαγών'}
            </button>
            {editingId !== null && (
              <button type="button" className="secondary" onClick={resetForm}>
                Ακύρωση
              </button>
            )}
          </div>
        </form>

        <section className="fields-area" aria-labelledby="fields-title">
          <div className="section-title">
            <h2 id="fields-title">Λίστα χωραφιών</h2>
          </div>

          {loading ? (
            <p className="card muted">Φόρτωση…</p>
          ) : fields.length === 0 ? (
            <div className="card empty">
              <p>
                <b>Δεν έχεις προσθέσει ακόμα κανένα χωράφι.</b>
              </p>
              <p className="muted">Ξεκίνα από τη φόρμα: όνομα, καλλιέργεια και στρέμματα.</p>
            </div>
          ) : (
            <ul className="field-list">
              {results.map(({ field: f, ...result }) => (
                <li
                  key={f.id}
                  className={`field-card${editingId === f.id ? ' is-editing' : ''}`}
                  style={{ '--c': cropColor(f.cropType) }}
                >
                  <FieldPlot field={f} />
                  <div className="field-body">
                    <div className="field-top">
                      <h3>{f.name}</h3>
                      <span className="crop-chip">{f.cropType}</span>
                    </div>
                    <p className="field-size">
                      <b>{num(f.sizeInStremmata)}</b> στρέμματα
                    </p>
                    <FieldStats result={result} max={maxPer} />
                    <div className="row-actions">
                      <button type="button" className="secondary" onClick={() => handleEdit(f)}>
                        Επεξεργασία
                      </button>
                      <button type="button" className="secondary" onClick={() => handleArchive(f)}>
                        Αρχειοθέτηση
                      </button>
                      {/* Διαγραφή μόνο αν δεν έχει καταχωρήσεις (π.χ. γράφτηκε κατά λάθος). */}
                      {entryCount(f.id) === 0 && (
                        <button type="button" className="danger" onClick={() => handleDelete(f)}>
                          Διαγραφή
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {archived.length > 0 && (
            <details className="archived">
              <summary>Αρχειοθετημένα ({archived.length})</summary>
              <ul>
                {archived.map((f) => (
                  <li key={f.id}>
                    <span>
                      <b>{f.name}</b> · {f.cropType} · {num(f.sizeInStremmata)} στρ.
                    </span>
                    <button type="button" className="secondary" onClick={() => handleRestore(f)}>
                      Επαναφορά
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </div>
    </main>
  )
}

export default FieldsPage
