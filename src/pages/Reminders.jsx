import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { clientPath } from '../lib/refs'
import {
  Alert,
  Badge,
  Btn,
  Field,
  Loading,
  Modal,
  PageHeader,
  Panel,
  SearchInput,
  Stat,
  Table,
  Td,
  Tr,
  btnSmall,
  fmtDateTime,
  inputCls,
  matchesName,
  toIso,
  useAction,
} from '../components/ui'

const emptyForm = { title: '', dueAt: '', clientId: '', investigationId: '' }

export default function Reminders() {
  const [reminders, setReminders] = useState([])
  const [due, setDue] = useState({ overdue: [], dueToday: [], total: 0 })
  const [status, setStatus] = useState('open')
  const [clients, setClients] = useState([])
  const [cases, setCases] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [nameQ, setNameQ] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const visibleReminders = reminders.filter((r) =>
    matchesName(nameQ, r.title, r.client?.fullName, r.investigation?.reference)
  )
  const action = useAction()

  async function load(s = status) {
    const [list, dueRes] = await Promise.all([api(`/reminders?status=${s}&limit=100`), api('/reminders/due')])
    setReminders(list.data.reminders)
    setDue(dueRes.data)
  }

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    load()
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [status])

  useEffect(() => {
    api('/clients?limit=100').then((r) => setClients(r.data.clients)).catch(() => {})
    api('/investigations?limit=100').then((r) => setCases(r.data.investigations)).catch(() => {})
  }, [])

  function closeForm() {
    setShowForm(false)
    setForm(emptyForm)
    action.setError('')
  }

  async function create() {
    await action.run(async () => {
      await api('/reminders', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          dueAt: toIso(form.dueAt),
          clientId: form.clientId || null,
          investigationId: form.investigationId || null,
        }),
      })
      setForm(emptyForm)
      setShowForm(false)
      await load()
    })
  }

  async function complete(id) {
    await action.run(async () => {
      await api(`/reminders/${id}/complete`, { method: 'POST' })
      await load()
    })
  }

  async function removeReminder(r) {
    if (!window.confirm(`Delete reminder “${r.title}”?`)) return
    await action.run(async () => {
      await api(`/reminders/${r.id}`, { method: 'DELETE' })
      await load()
    }, 'Reminder deleted')
  }

  const now = Date.now()

  return (
    <div className="space-y-6">
      <PageHeader title="Reminders" subtitle="Your follow-ups and deadlines.">
        <Btn icon="plus" onClick={() => setShowForm(true)}>
          New reminder
        </Btn>
      </PageHeader>
      <Alert error={loadError} />

      {loading && reminders.length === 0 && !loadError ? (
        <Loading label="Loading reminders…" size="lg" center />
      ) : (
      <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Stat label="Overdue" value={due.overdue.length} tone={due.overdue.length ? 'red' : 'slate'} />
        <Stat label="Due today" value={due.dueToday.length} tone={due.dueToday.length ? 'amber' : 'slate'} />
        <Stat label="Total due now" value={due.total} />
      </div>

      {due.total > 0 && (
        <Panel title="Due now">
          <ul className="space-y-2 text-sm">
            {[...due.overdue, ...due.dueToday].map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <p className="font-medium text-slate-900">{r.title}</p>
                  <p className="text-slate-500">
                    {fmtDateTime(r.dueAt)}
                    {r.client && ` · ${r.client.fullName}`}
                    {r.investigation && ` · ${r.investigation.reference}`}
                  </p>
                </div>
                <button type="button" disabled={action.busy} onClick={() => complete(r.id)} className={btnSmall}>
                  Complete
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Modal
        open={showForm}
        onClose={closeForm}
        title="Create reminder"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="plus" loading={action.busy} disabled={action.busy || !form.title.trim() || !form.dueAt} onClick={create}>
              Save reminder
            </Btn>
          </>
        }
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Title *" className="md:col-span-2">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Due *">
              <input type="datetime-local" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Client">
              <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className={inputCls}>
                <option value="">None</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Case">
              <select value={form.investigationId} onChange={(e) => setForm({ ...form, investigationId: e.target.value })} className={inputCls}>
                <option value="">None</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.reference} — {c.client?.fullName}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="mt-4">
            <Alert error={action.error} />
          </div>
      </Modal>

      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
        <SearchInput
          value={nameQ}
          onChange={(e) => setNameQ(e.target.value)}
          placeholder="Filter by name…"
          className="w-full sm:flex-1 sm:max-w-sm"
        />
        <span className="text-slate-600 self-center">Show</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-slate-300 px-3 py-2 bg-white">
          {['open', 'overdue', 'completed', 'all'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {!showForm && <Alert error={action.error} />}

      <Table
        columns={['Title', 'Due', 'Client', 'Case', 'Status', '']}
        loading={loading}
        isEmpty={visibleReminders.length === 0}
        empty={nameQ.trim() ? 'No reminders match that name.' : 'No reminders.'}
      >
        {visibleReminders.map((r) => {
          const done = Boolean(r.completedAt)
          const overdue = !done && new Date(r.dueAt).getTime() < now
          return (
            <Tr key={r.id}>
              <Td className={`font-medium ${done ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{r.title}</Td>
              <Td>{fmtDateTime(r.dueAt)}</Td>
              <Td>
                {r.client ? (
                  <Link to={clientPath(r.client)} className="hover:underline">
                    {r.client.fullName}
                  </Link>
                ) : (
                  '—'
                )}
              </Td>
              <Td>
                {r.investigation ? (
                  <Link to={`/cases/${encodeURIComponent(r.investigation.reference)}`} className="hover:underline">
                    {r.investigation.reference}
                  </Link>
                ) : (
                  '—'
                )}
              </Td>
              <Td>
                <Badge status={done ? 'COMPLETED' : overdue ? 'OVERDUE' : 'OPEN'} tone={done ? 'green' : overdue ? 'red' : 'sky'} />
              </Td>
              <Td className="whitespace-nowrap space-x-1">
                {!done && (
                  <button type="button" disabled={action.busy} onClick={() => complete(r.id)} className={btnSmall}>
                    Complete
                  </button>
                )}
                <button
                  type="button"
                  disabled={action.busy}
                  onClick={() => removeReminder(r)}
                  className={`${btnSmall} text-red-700`}
                >
                  Delete
                </button>
              </Td>
            </Tr>
          )
        })}
      </Table>
      </>
      )}
    </div>
  )
}
