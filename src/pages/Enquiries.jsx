import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { clientPath } from '../lib/refs'
import { useAuth } from '../context/AuthContext'
import { Btn, Loading, MANAGEMENT_ROLES, Modal, SearchInput, matchesName } from '../components/ui'

const emptyForm = {
  clientId: '',
  serviceId: '',
  summary: '',
  source: 'CLIENT_TELEPHONE',
  notes: '',
}

export default function Enquiries() {
  const { user } = useAuth()
  const canRemove = MANAGEMENT_ROLES.includes(user?.role)
  const [enquiries, setEnquiries] = useState([])
  const [clients, setClients] = useState([])
  const [services, setServices] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [nameQ, setNameQ] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)

  async function load() {
    const [enq, cli, svc] = await Promise.all([
      api('/enquiries?limit=100'),
      api('/clients?limit=100'),
      api('/dashboard/services'),
    ])
    setEnquiries(enq.data.enquiries)
    setClients(cli.data.clients)
    setServices(svc.data.services)
  }

  useEffect(() => {
    setLoading(true)
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function save() {
    setError('')
    if (!form.clientId || form.summary.trim().length < 3) {
      setError('Client and summary (min 3 characters) are required')
      return
    }
    try {
      await api('/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          serviceId: form.serviceId || null,
        }),
      })
      setShowForm(false)
      setForm(emptyForm)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  function closeForm() {
    setShowForm(false)
    setForm(emptyForm)
    setError('')
  }

  async function removeEnquiry(e) {
    if (!window.confirm(`Delete enquiry for ${e.client?.fullName || 'client'}? Linked quotations will also be removed.`)) return
    setError('')
    setBusyId(e.id)
    try {
      await api(`/enquiries/${e.id}`, { method: 'DELETE' })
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
          <h2 className="text-2xl font-semibold text-slate-900">Enquiries</h2>
          <p className="text-sm text-slate-600 mt-1">Track new and outstanding enquiries.</p>
        </div>
        <Btn icon="plus" variant="dark" onClick={() => setShowForm(true)}>
          New enquiry
        </Btn>
      </div>

      <Modal
        open={showForm}
        onClose={closeForm}
        title="New enquiry"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="save" variant="dark" onClick={save}>Save enquiry</Btn>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm">
            <span className="text-slate-600">Client *</span>
            <select
              value={form.clientId}
              onChange={(e) => setForm((p) => ({ ...p, clientId: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            >
              <option value="">Select client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-slate-600">Service</span>
            <select
              value={form.serviceId}
              onChange={(e) => setForm((p) => ({ ...p, serviceId: e.target.value }))}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            >
              <option value="">Not selected</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-slate-600">Summary *</span>
            <textarea
              value={form.summary}
              onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
              rows={3}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </Modal>

      {error && !showForm && <p className="text-sm text-red-600">{error}</p>}

      <SearchInput
        value={nameQ}
        onChange={(e) => setNameQ(e.target.value)}
        placeholder="Filter by client name…"
        className="w-full sm:max-w-sm"
      />

      {loading ? (
        <Loading label="Loading enquiries…" size="lg" center />
      ) : (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Summary</th>
              <th className="px-4 py-3 font-medium">Service</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Created</th>
              {canRemove && <th className="px-4 py-3 font-medium" />}
            </tr>
          </thead>
          <tbody>
            {enquiries.filter((e) => matchesName(nameQ, e.client?.fullName, e.service?.name, e.summary)).length === 0 && (
              <tr>
                <td colSpan={canRemove ? 6 : 5} className="px-4 py-6 text-slate-500 text-center">
                  {nameQ.trim() ? 'No enquiries match that name.' : 'No enquiries yet.'}
                </td>
              </tr>
            )}
            {enquiries
              .filter((e) => matchesName(nameQ, e.client?.fullName, e.service?.name, e.summary))
              .map((e) => (
              <tr key={e.id} className="border-b border-slate-100">
                <td className="px-4 py-3">
                  <Link to={clientPath(e.client)} className="hover:underline">
                    {e.client.fullName}
                  </Link>
                </td>
                <td className="px-4 py-3">{e.summary}</td>
                <td className="px-4 py-3 text-slate-600">{e.service?.name || '—'}</td>
                <td className="px-4 py-3">{e.status}</td>
                <td className="px-4 py-3 text-slate-600">
                  {new Date(e.createdAt).toLocaleDateString()}
                </td>
                {canRemove && (
                  <td className="px-4 py-3 text-right">
                    <Btn
                      variant="small"
                      className="text-red-700 border-red-200 hover:bg-red-50"
                      loading={busyId === e.id}
                      disabled={Boolean(busyId)}
                      onClick={() => removeEnquiry(e)}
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
