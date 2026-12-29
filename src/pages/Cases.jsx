import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import {
  Alert,
  Badge,
  Btn,
  CASE_STATUSES,
  Field,
  Modal,
  PageHeader,
  SearchInput,
  Table,
  Td,
  Tr,
  btnSecondary,
  fmtDate,
  inputCls,
  label,
  money,
  numOrNull,
  useAction,
} from '../components/ui'

const emptyForm = { clientId: '', serviceId: '', quotedPrice: '', agreedPrice: '', instructions: '' }
const emptyService = { name: '', standardPrice: '' }

export default function Cases() {
  const [searchParams] = useSearchParams()
  const prefillClient = searchParams.get('clientId') || ''
  const [cases, setCases] = useState([])
  const [clients, setClients] = useState([])
  const [services, setServices] = useState([])
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [q, setQ] = useState('')
  const [form, setForm] = useState({ ...emptyForm, clientId: prefillClient })
  const [showForm, setShowForm] = useState(Boolean(prefillClient))
  const [showNewService, setShowNewService] = useState(false)
  const [newService, setNewService] = useState(emptyService)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const action = useAction()
  const serviceAction = useAction()

  async function load(s = status, search = q) {
    const query = new URLSearchParams({ limit: '100' })
    if (s) query.set('status', s)
    if (search) query.set('q', search)
    const res = await api(`/investigations?${query}`)
    setCases(res.data.investigations)
  }

  async function loadServices() {
    const r = await api('/services?active=true&limit=200')
    setServices(r.data.services || [])
    return r.data.services || []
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
    loadServices().catch(() => {})
  }, [])

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function closeForm() {
    setShowForm(false)
    setForm({ ...emptyForm, clientId: prefillClient })
    setShowNewService(false)
    setNewService(emptyService)
    action.setError('')
    serviceAction.setError('')
  }

  function onServiceChange(serviceId) {
    if (serviceId === '__new__') {
      setShowNewService(true)
      setForm((prev) => ({ ...prev, serviceId: '' }))
      return
    }
    const svc = services.find((s) => s.id === serviceId)
    setShowNewService(false)
    setForm((prev) => ({
      ...prev,
      serviceId,
      quotedPrice: prev.quotedPrice === '' && svc?.standardPrice != null ? String(svc.standardPrice) : prev.quotedPrice,
    }))
  }

  async function addService() {
    await serviceAction.run(async () => {
      const name = newService.name.trim()
      if (!name) throw new Error('Service name is required')
      const res = await api('/services', {
        method: 'POST',
        body: JSON.stringify({
          name,
          standardPrice: numOrNull(newService.standardPrice),
          isActive: true,
        }),
      })
      const created = res.data.service
      const list = await loadServices()
      const selected = list.find((s) => s.id === created.id) || created
      setServices((prev) => (prev.some((s) => s.id === selected.id) ? prev : [...prev, selected]))
      setForm((prev) => ({
        ...prev,
        serviceId: selected.id,
        quotedPrice:
          prev.quotedPrice === '' && selected.standardPrice != null
            ? String(selected.standardPrice)
            : prev.quotedPrice,
      }))
      setNewService(emptyService)
      setShowNewService(false)
    })
  }

  async function create() {
    await action.run(async () => {
      await api('/investigations', {
        method: 'POST',
        body: JSON.stringify({
          clientId: form.clientId,
          serviceId: form.serviceId || null,
          quotedPrice: numOrNull(form.quotedPrice),
          agreedPrice: numOrNull(form.agreedPrice),
          instructions: form.instructions || null,
        }),
      })
      setForm(emptyForm)
      setShowForm(false)
      setShowNewService(false)
      setNewService(emptyService)
      await load()
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Cases" subtitle="Investigation cases from enquiry to completion.">
        <Btn icon="plus" onClick={() => setShowForm(true)}>
          Create case
        </Btn>
      </PageHeader>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setLoading(true)
          load()
            .catch((err) => setLoadError(err.message))
            .finally(() => setLoading(false))
        }}
        className="flex flex-col sm:flex-row sm:flex-wrap gap-2"
      >
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search reference, client, service…"
          className="w-full sm:flex-1 sm:min-w-48"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-auto rounded-md border border-slate-300 px-3 py-2 text-sm bg-white">
          <option value="">All statuses</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
        <Btn type="submit" icon="search" variant="secondary" className="w-full sm:w-auto">
          Search
        </Btn>
      </form>
      <Alert error={loadError} />

      <Modal
        open={showForm}
        onClose={closeForm}
        title="Create case"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="plus" loading={action.busy} disabled={action.busy || !form.clientId} onClick={create}>
              {action.busy ? 'Creating…' : 'Create case'}
            </Btn>
          </>
        }
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Client *">
              <select value={form.clientId} onChange={(e) => set('clientId', e.target.value)} className={inputCls}>
                <option value="">Select client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
                {prefillClient && !clients.some((c) => c.id === prefillClient) && (
                  <option value={prefillClient}>Selected client</option>
                )}
              </select>
            </Field>
            <Field label="Service">
              <select
                value={showNewService ? '__new__' : form.serviceId}
                onChange={(e) => onServiceChange(e.target.value)}
                className={inputCls}
              >
                <option value="">Select service…</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.standardPrice != null ? ` (£${Number(s.standardPrice).toFixed(2)})` : ''}
                  </option>
                ))}
                <option value="__new__">+ Add new service…</option>
              </select>
            </Field>
            <Field label="Quoted price (£)">
              <input type="number" min="0" step="0.01" value={form.quotedPrice} onChange={(e) => set('quotedPrice', e.target.value)} className={inputCls} />
            </Field>
            {showNewService && (
              <div className="md:col-span-2 rounded-md border border-slate-200 bg-slate-50 p-3 space-y-3">
                <p className="text-sm font-medium text-slate-800">Add service option</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Field label="Service name *">
                    <input
                      value={newService.name}
                      onChange={(e) => setNewService((p) => ({ ...p, name: e.target.value }))}
                      className={inputCls}
                      placeholder="e.g. Surveillance"
                    />
                  </Field>
                  <Field label="Standard price (£)">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newService.standardPrice}
                      onChange={(e) => setNewService((p) => ({ ...p, standardPrice: e.target.value }))}
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Alert error={serviceAction.error} />
                <div className="flex flex-wrap gap-2">
                  <Btn
                    icon="plus"
                    variant="secondary"
                    loading={serviceAction.busy}
                    disabled={serviceAction.busy || !newService.name.trim()}
                    onClick={addService}
                  >
                    {serviceAction.busy ? 'Adding…' : 'Save service'}
                  </Btn>
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => {
                      setShowNewService(false)
                      setNewService(emptyService)
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <Field label="Agreed price (£)">
              <input type="number" min="0" step="0.01" value={form.agreedPrice} onChange={(e) => set('agreedPrice', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Instructions" className="md:col-span-2">
              <textarea rows={3} value={form.instructions} onChange={(e) => set('instructions', e.target.value)} className={inputCls} />
            </Field>
          </div>
          <div className="mt-4">
            <Alert error={action.error} />
          </div>
      </Modal>

      <Table
        columns={['Reference', 'Client', 'Service', 'Status', 'Investigator', 'Agreed', 'Updated']}
        loading={loading}
        isEmpty={cases.length === 0}
        empty="No cases found."
      >
        {cases.map((c) => (
          <Tr key={c.id}>
            <Td>
              <Link to={`/cases/${encodeURIComponent(c.reference)}`} className="font-medium text-slate-900 hover:underline">
                {c.reference}
              </Link>
            </Td>
            <Td>{c.client?.fullName || '—'}</Td>
            <Td>{c.service?.name || '—'}</Td>
            <Td>
              <Badge status={c.status} />
            </Td>
            <Td>
              {c.assignedInvestigator ? `${c.assignedInvestigator.firstName} ${c.assignedInvestigator.lastName}` : '—'}
            </Td>
            <Td>{money(c.agreedPrice)}</Td>
            <Td>{fmtDate(c.updatedAt)}</Td>
          </Tr>
        ))}
      </Table>
    </div>
  )
}
