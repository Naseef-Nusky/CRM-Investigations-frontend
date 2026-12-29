import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { clientPath } from '../lib/refs'
import { Btn, EmailLink, Loading, Modal, PhoneLink, SearchInput } from '../components/ui'

const emptyForm = {
  fullName: '',
  telephone: '',
  email: '',
  addressLine1: '',
  city: '',
  postcode: '',
  enquirySource: '',
  notes: '',
}

export default function Clients() {
  const [clients, setClients] = useState([])
  const [q, setQ] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [duplicates, setDuplicates] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  async function load(search = q) {
    const res = await api(`/clients?q=${encodeURIComponent(search)}`)
    setClients(res.data.clients)
  }

  async function loadWithSpinner(search = q) {
    setLoading(true)
    try {
      await load(search)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWithSpinner().catch((err) => setError(err.message))
  }, [])

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function closeForm() {
    setShowForm(false)
    setForm(emptyForm)
    setError('')
    setDuplicates([])
  }

  async function save(force = false) {
    setError('')
    setDuplicates([])
    if (!form.fullName.trim()) {
      setError('Full name is required')
      return
    }
    setSaving(true)
    try {
      const path = force ? '/clients?force=true' : '/clients'
      await api(path, {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          email: form.email || null,
        }),
      })
      setForm(emptyForm)
      setShowForm(false)
      await load()
    } catch (err) {
      if (err.status === 409 && err.payload?.data?.duplicates) {
        setDuplicates(err.payload.data.duplicates)
        setError(err.message)
      } else {
        setError(err.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Clients</h2>
          <p className="text-sm text-slate-600 mt-1">Central client database</p>
        </div>
        <Btn icon="plus" variant="dark" onClick={() => setShowForm(true)}>
          New client
        </Btn>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          loadWithSpinner().catch((err) => setError(err.message))
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by name, email, phone…"
          className="w-full sm:flex-1"
        />
        <Btn type="submit" icon="search" variant="secondary" className="shrink-0">
          Search
        </Btn>
      </form>

      <Modal
        open={showForm}
        onClose={closeForm}
        title="Create client"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="save" variant="dark" loading={saving} disabled={saving} onClick={() => save(false)}>
              {saving ? 'Saving…' : 'Save client'}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              ['fullName', 'Full name *', 'e.g. Amelia Hughes'],
              ['telephone', 'Telephone', '07xxx xxxxxx'],
              ['email', 'Email', 'name@example.com'],
              ['addressLine1', 'Address', 'Street address'],
              ['city', 'City', 'Town or city'],
              ['postcode', 'Postcode', 'e.g. SW1A 1AA'],
              ['enquirySource', 'Enquiry source', 'Web, referral, phone…'],
            ].map(([key, label, hint]) => (
              <label key={key} className="text-sm">
                <span className="text-slate-600">{label}</span>
                <input
                  value={form[key]}
                  onChange={(e) => updateField(key, e.target.value)}
                  placeholder={hint}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 placeholder:text-slate-400"
                />
              </label>
            ))}
            <label className="text-sm md:col-span-2">
              <span className="text-slate-600">Notes</span>
              <textarea
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                rows={3}
                placeholder="Optional notes…"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 placeholder:text-slate-400"
              />
            </label>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {duplicates.length > 0 && (
            <div className="text-sm bg-amber-50 border border-amber-200 rounded-md p-3">
              <p className="font-medium text-amber-900">Possible duplicates:</p>
              <ul className="mt-1 list-disc ml-5 text-amber-800">
                {duplicates.map((d) => (
                  <li key={d.id}>
                    {d.fullName} · <PhoneLink value={d.telephone} /> · <EmailLink value={d.email} />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => save(true)}
                className="mt-2 text-amber-900 underline"
              >
                Create anyway
              </button>
            </div>
          )}
        </div>
      </Modal>

      {loading ? (
        <Loading label="Loading clients…" size="lg" center />
      ) : (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="px-4 py-3 font-medium">Client ID</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 font-medium">Activity</th>
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-slate-500 text-center">
                  {q.trim() ? 'No clients match that search.' : 'No clients yet.'}
                </td>
              </tr>
            )}
            {clients.map((c) => (
              <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={clientPath(c)} className="font-medium text-slate-900 hover:underline">
                    {c.reference || '—'}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Link to={clientPath(c)} className="text-slate-900 hover:underline">
                    {c.fullName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  <PhoneLink value={c.telephone} />
                </td>
                <td className="px-4 py-3 text-slate-600">
                  <EmailLink value={c.email} />
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {c.owner ? `${c.owner.firstName} ${c.owner.lastName}` : '—'}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {c._count?.callLogs || 0} calls · {c._count?.enquiries || 0} enquiries
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  )
}
