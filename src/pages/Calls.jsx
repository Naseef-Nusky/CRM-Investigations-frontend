import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { clientPath } from '../lib/refs'
import { useAuth } from '../context/AuthContext'
import { Btn, Loading, MANAGEMENT_ROLES, Modal, SearchInput } from '../components/ui'

const OUTCOMES = [
  'NEW_ENQUIRY',
  'QUOTATION_DISCUSSED',
  'SERVICE_AGREED',
  'PAYMENT_DISCUSSED',
  'PAYMENT_CONFIRMED',
  'AWAITING_CLIENT_DECISION',
  'SERVICE_DECLINED',
  'FOLLOW_UP_REQUIRED',
  'INVESTIGATION_UPDATE',
  'GENERAL_ENQUIRY',
  'NO_ANSWER',
  'VOICEMAIL_LEFT',
]

const emptyForm = {
  direction: 'INCOMING',
  telephone: '',
  personSpokenTo: '',
  clientId: '',
  purpose: '',
  servicesDiscussed: '',
  notes: '',
  actionsAgreed: '',
  followUpAt: '',
  outcome: 'GENERAL_ENQUIRY',
  contactOrigin: 'CLIENT_TELEPHONE',
}

export default function Calls() {
  const { user } = useAuth()
  const canRemove = MANAGEMENT_ROLES.includes(user?.role)
  const [searchParams] = useSearchParams()
  const [calls, setCalls] = useState([])
  const [clients, setClients] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    const callbacks = searchParams.get('callbacks') === 'true'
    const query = new URLSearchParams()
    if (q) query.set('q', q)
    if (callbacks) query.set('callbacks', 'true')
    const res = await api(`/calls?${query.toString()}`)
    setCalls(res.data.calls)
  }

  useEffect(() => {
    setLoading(true)
    Promise.all([
      load(),
      api('/clients?limit=100').then((res) => setClients(res.data.clients)),
    ])
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [searchParams])

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function closeForm() {
    setShowForm(false)
    setForm(emptyForm)
    setError('')
  }

  async function save() {
    setError('')
    if (!form.outcome) {
      setError('Outcome is required')
      return
    }
    try {
      const body = {
        ...form,
        clientId: form.clientId || null,
        followUpAt: form.followUpAt ? new Date(form.followUpAt).toISOString() : null,
      }
      await api('/calls', { method: 'POST', body: JSON.stringify(body) })
      setForm(emptyForm)
      setShowForm(false)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeCall(call) {
    if (!window.confirm('Delete this call log entry?')) return
    setError('')
    setBusyId(call.id)
    try {
      await api(`/calls/${call.id}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Call management</h2>
          <p className="text-sm text-slate-600 mt-1">
            Full telephone history, including enquiries that never convert.
          </p>
        </div>
        <Btn icon="plus" variant="dark" onClick={() => setShowForm(true)}>
          Log call
        </Btn>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setLoading(true)
          load()
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false))
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search calls…"
          className="w-full sm:flex-1"
        />
        <Btn type="submit" icon="search" variant="secondary" className="shrink-0">
          Search
        </Btn>
      </form>

      <Modal
        open={showForm}
        onClose={closeForm}
        title="Log a call"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="save" variant="dark" onClick={save}>Save call</Btn>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-sm">
              <span className="text-slate-600">Direction</span>
              <select
                value={form.direction}
                onChange={(e) => updateField('direction', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="INCOMING">Incoming</option>
                <option value="OUTGOING">Outgoing</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="text-slate-600">Outcome *</span>
              <select
                value={form.outcome}
                onChange={(e) => updateField('outcome', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              >
                {OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {o.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-slate-600">Client</span>
              <select
                value={form.clientId}
                onChange={(e) => updateField('clientId', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">No client linked</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-slate-600">Telephone</span>
              <input
                value={form.telephone}
                onChange={(e) => updateField('telephone', e.target.value)}
                placeholder="07xxx xxxxxx"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 placeholder:text-slate-400"
              />
            </label>
            <label className="text-sm">
              <span className="text-slate-600">Person spoken to</span>
              <input
                value={form.personSpokenTo}
                onChange={(e) => updateField('personSpokenTo', e.target.value)}
                placeholder="Name"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 placeholder:text-slate-400"
              />
            </label>
            <label className="text-sm">
              <span className="text-slate-600">Follow-up date/time</span>
              <input
                type="datetime-local"
                value={form.followUpAt}
                onChange={(e) => updateField('followUpAt', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="text-sm md:col-span-2">
              <span className="text-slate-600">Purpose</span>
              <input
                value={form.purpose}
                onChange={(e) => updateField('purpose', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="text-sm md:col-span-2">
              <span className="text-slate-600">Services discussed</span>
              <input
                value={form.servicesDiscussed}
                onChange={(e) => updateField('servicesDiscussed', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="text-sm md:col-span-2">
              <span className="text-slate-600">Notes</span>
              <textarea
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                rows={4}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="text-sm md:col-span-2">
              <span className="text-slate-600">Actions agreed</span>
              <input
                value={form.actionsAgreed}
                onChange={(e) => updateField('actionsAgreed', e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </Modal>

      {loading ? (
        <Loading label="Loading calls…" size="lg" center />
      ) : (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Direction</th>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Outcome</th>
              <th className="px-4 py-3 font-medium">Handler</th>
              {canRemove && <th className="px-4 py-3 font-medium" />}
            </tr>
          </thead>
          <tbody>
            {calls.length === 0 && (
              <tr>
                <td colSpan={canRemove ? 6 : 5} className="px-4 py-6 text-slate-500 text-center">
                  No calls found.
                </td>
              </tr>
            )}
            {calls.map((call) => (
              <tr key={call.id} className="border-b border-slate-100">
                <td className="px-4 py-3 text-slate-600">
                  {new Date(call.contactedAt).toLocaleString()}
                </td>
                <td className="px-4 py-3">{call.direction}</td>
                <td className="px-4 py-3">
                  {call.client ? (
                    <Link to={clientPath(call.client)} className="hover:underline">
                      {call.client.fullName}
                    </Link>
                  ) : (
                    call.personSpokenTo || '—'
                  )}
                </td>
                <td className="px-4 py-3">{call.outcome.replaceAll('_', ' ')}</td>
                <td className="px-4 py-3 text-slate-600">
                  {call.handler?.firstName} {call.handler?.lastName}
                </td>
                {canRemove && (
                  <td className="px-4 py-3 text-right">
                    <Btn
                      variant="small"
                      className="text-red-700 border-red-200 hover:bg-red-50"
                      loading={busyId === call.id}
                      disabled={Boolean(busyId)}
                      onClick={() => removeCall(call)}
                    >
                      Delete
                    </Btn>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  )
}
