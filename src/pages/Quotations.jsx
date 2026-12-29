import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { clientPath } from '../lib/refs'
import { useAuth } from '../context/AuthContext'
import {
  Alert,
  Badge,
  Btn,
  Field,
  MANAGEMENT_ROLES,
  Modal,
  PageHeader,
  SearchInput,
  Table,
  Td,
  Tr,
  btnSmall,
  fmtDate,
  fmtDateTime,
  inputCls,
  matchesName,
  money,
  toIso,
  useAction,
} from '../components/ui'

const emptyForm = { serviceId: '', amount: '', details: '', enquiryId: '', followUpAt: '' }
const STATUSES = ['ISSUED', 'ACCEPTED', 'DECLINED', 'EXPIRED']

export default function Quotations() {
  const { user } = useAuth()
  const canRemove = MANAGEMENT_ROLES.includes(user?.role)
  const [quotations, setQuotations] = useState([])
  const [services, setServices] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [status, setStatus] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [nameQ, setNameQ] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const visibleQuotes = quotations.filter((q) =>
    matchesName(nameQ, q.enquiry?.client?.fullName, q.service?.name, q.details)
  )
  const action = useAction()

  async function load(s = status) {
    const res = await api(`/quotations?limit=100${s ? `&status=${s}` : ''}`)
    setQuotations(res.data.quotations)
  }

  useEffect(() => {
    setLoading(true)
    setLoadError('')
    load()
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [status])

  useEffect(() => {
    api('/services?active=true&limit=200').then((r) => setServices(r.data.services)).catch(() => {})
    api('/enquiries?limit=100').then((r) => setEnquiries(r.data.enquiries)).catch(() => {})
  }, [])

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function closeForm() {
    setShowForm(false)
    setForm(emptyForm)
    action.setError('')
  }

  function onServiceChange(serviceId) {
    const svc = services.find((s) => s.id === serviceId)
    setForm((prev) => ({
      ...prev,
      serviceId,
      amount: prev.amount === '' && svc?.standardPrice != null ? String(svc.standardPrice) : prev.amount,
    }))
  }

  async function create() {
    await action.run(async () => {
      await api('/quotations', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: form.serviceId,
          amount: Number(form.amount),
          details: form.details || null,
          enquiryId: form.enquiryId || null,
          followUpAt: toIso(form.followUpAt),
        }),
      })
      setForm(emptyForm)
      setShowForm(false)
      await load()
    })
  }

  async function setQuoteStatus(id, next) {
    await action.run(async () => {
      await api(`/quotations/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) })
      await load()
    })
  }

  async function removeQuote(q) {
    if (!window.confirm(`Delete quotation for ${q.service?.name || 'service'} (${money(q.amount)})?`)) return
    await action.run(async () => {
      await api(`/quotations/${q.id}`, { method: 'DELETE' })
      await load()
    }, 'Quotation deleted')
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Quotations" subtitle="Issued quotes and their outcome.">
        <Btn icon="plus" onClick={() => setShowForm(true)}>
          New quotation
        </Btn>
      </PageHeader>
      <Alert error={loadError} />

      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
        <SearchInput
          value={nameQ}
          onChange={(e) => setNameQ(e.target.value)}
          placeholder="Filter by client or service name…"
          className="w-full sm:flex-1 sm:max-w-sm"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-slate-300 px-3 py-2 bg-white">
          <option value="">All</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <Modal
        open={showForm}
        onClose={closeForm}
        title="Create quotation"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="plus" loading={action.busy} disabled={action.busy || !form.serviceId || form.amount === ''} onClick={create}>
              {action.busy ? 'Saving…' : 'Save quotation'}
            </Btn>
          </>
        }
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Service *">
              <select value={form.serviceId} onChange={(e) => onServiceChange(e.target.value)} className={inputCls}>
                <option value="">Select service…</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Amount (£) *">
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => set('amount', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Enquiry (optional)">
              <select value={form.enquiryId} onChange={(e) => set('enquiryId', e.target.value)} className={inputCls}>
                <option value="">None</option>
                {enquiries.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.client?.fullName} — {e.summary.slice(0, 60)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Follow-up">
              <input type="datetime-local" value={form.followUpAt} onChange={(e) => set('followUpAt', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Details" className="md:col-span-2">
              <textarea rows={3} value={form.details} onChange={(e) => set('details', e.target.value)} className={inputCls} />
            </Field>
          </div>
          <div className="mt-4">
            <Alert error={action.error} />
          </div>
      </Modal>

      {!showForm && <Alert error={action.error} />}

      <Table
        columns={['Service', 'Client / enquiry', 'Amount', 'Status', 'Follow-up', 'Created', '']}
        loading={loading}
        isEmpty={visibleQuotes.length === 0}
        empty={nameQ.trim() ? 'No quotations match that name.' : 'No quotations.'}
      >
        {visibleQuotes.map((q) => (
          <Tr key={q.id}>
            <Td className="font-medium text-slate-900">{q.service?.name || '—'}</Td>
            <Td>
              {q.enquiry?.client ? (
                <Link to={clientPath(q.enquiry.client)} className="hover:underline">
                  {q.enquiry.client.fullName}
                </Link>
              ) : (
                '—'
              )}
              {q.enquiry?.summary && <p className="text-xs text-slate-500">{q.enquiry.summary}</p>}
              {q.details && <p className="text-xs text-slate-500 mt-0.5">{q.details}</p>}
            </Td>
            <Td>{money(q.amount)}</Td>
            <Td>
              <Badge status={q.status} />
            </Td>
            <Td>{fmtDateTime(q.followUpAt)}</Td>
            <Td>{fmtDate(q.createdAt)}</Td>
            <Td className="whitespace-nowrap">
              <button
                type="button"
                disabled={action.busy}
                onClick={() =>
                  action.run(() => api(`/quotations/${q.id}/send`, { method: 'POST', body: '{}' }), 'Quotation emailed')
                }
                className={btnSmall}
              >
                Email
              </button>{' '}
              {q.status === 'ISSUED' && (
                <>
                  <button type="button" disabled={action.busy} onClick={() => setQuoteStatus(q.id, 'ACCEPTED')} className={btnSmall}>
                    Accept
                  </button>{' '}
                  <button type="button" disabled={action.busy} onClick={() => setQuoteStatus(q.id, 'DECLINED')} className={btnSmall}>
                    Decline
                  </button>
                </>
              )}
              {canRemove && (
                <>
                  {' '}
                  <button
                    type="button"
                    disabled={action.busy}
                    onClick={() => removeQuote(q)}
                    className={`${btnSmall} text-red-700`}
                  >
                    Delete
                  </button>
                </>
              )}
            </Td>
          </Tr>
        ))}
      </Table>
    </div>
  )
}
