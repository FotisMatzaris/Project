import { useState } from 'react'
import CardHead from './CardHead.jsx'
import Icon from './Icon.jsx'
import { dueInfo, sortTasks } from './tasks'
import './Tasks.css'

// Πόσες εργασίες φαίνονται πριν πατήσεις «Δείξε όλες».
const VISIBLE = 5

// Μία γραμμή: τικ αριστερά, κείμενο στη μέση (πάτημα = επεξεργασία), προθεσμία δεξιά.
function TaskRow({ task, fields, busy, onToggle, onEdit }) {
  const done = Boolean(task.completedAt)
  const fieldName = fields.find((f) => f.id === task.fieldId)?.name ?? 'Γενικό'
  const due = task.dueDate && !done ? dueInfo(task.dueDate) : null
  return (
    <li className={`todo${done ? ' is-done' : ''}`}>
      <label className="todo-check">
        <input
          type="checkbox"
          checked={done}
          disabled={busy}
          onChange={() => onToggle(task)}
          aria-label={`Έγινε: ${task.title}`}
        />
      </label>
      <button type="button" className="todo-text" onClick={() => onEdit(task)}>
        <strong>{task.title}</strong>
        <span>{fieldName}</span>
      </button>
      {due && <span className={`due ${due.tone}`}>{due.text}</span>}
    </li>
  )
}

// Κάρτα «Να μην ξεχάσεις» της Αρχικής.
function TasksCard({ tasks, fields, loading, onToggle, onEdit, onNew }) {
  // Όσες τικάρεις τώρα μένουν στη θέση τους διαγραμμένες, για να μπορείς να το αναιρέσεις.
  // Την επόμενη φορά που θα ανοίξει η Αρχική, θα είναι στις «Ολοκληρωμένες».
  const [ticked, setTicked] = useState([])
  const [busyId, setBusyId] = useState(null)
  const [showAll, setShowAll] = useState(false)

  const left = tasks.filter((t) => !t.completedAt).length
  const current = sortTasks(tasks.filter((t) => !t.completedAt || ticked.includes(t.id)))
  // Οι πιο πρόσφατα ολοκληρωμένες πρώτες.
  const finished = tasks
    .filter((t) => t.completedAt && !ticked.includes(t.id))
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
  const visible = showAll ? current : current.slice(0, VISIBLE)

  async function toggle(task) {
    setBusyId(task.id)
    // Μπαίνει στη λίστα πριν την απάντηση, ώστε η γραμμή να μην «πηδήξει» ούτε στιγμή.
    setTicked((prev) => [...prev, task.id])
    await onToggle(task)
    setBusyId(null)
  }

  const rows = (list) =>
    list.map((t) => (
      <TaskRow
        key={t.id}
        task={t}
        fields={fields}
        busy={busyId === t.id}
        onToggle={toggle}
        onEdit={onEdit}
      />
    ))

  return (
    <section className="card line-warn">
      <CardHead
        icon="calendar"
        tone="warn"
        title="Να μην ξεχάσεις"
        subtitle="Εργασίες και προθεσμίες"
      >
        {tasks.length > 0 && (
          // Το key αλλάζει μαζί με τον αριθμό, οπότε το κουμπάκι ξαναπαίζει το μικρό «πήδημα».
          <span
            key={left}
            className={`count-badge${left === 0 ? ' is-clear' : ''}`}
            role="img"
            aria-label={left === 0 ? 'Όλες έγιναν' : `Εκκρεμούν ${left}`}
          >
            {left || '✓'}
          </span>
        )}
      </CardHead>

      {loading ? (
        <p className="muted">Φόρτωση…</p>
      ) : (
        <>
          {current.length === 0 ? (
            <p className="muted">Δεν εκκρεμεί τίποτα.</p>
          ) : (
            <ul className="todos">{rows(visible)}</ul>
          )}

          <div className="todo-actions">
            <button type="button" className="todo-link" onClick={onNew}>
              <Icon name="plus" />
              Νέα εργασία
            </button>
            {current.length > VISIBLE && (
              <button type="button" className="todo-link" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Δείξε λιγότερες' : `Δείξε όλες (${current.length})`}
              </button>
            )}
          </div>

          {finished.length > 0 && (
            <details className="todo-finished">
              <summary>Ολοκληρωμένες ({finished.length})</summary>
              <ul className="todos">{rows(finished)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  )
}

export default TasksCard
