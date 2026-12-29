import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, apiDownload } from '../lib/api'
import { clientPath } from '../lib/refs'
import { useAuth } from '../context/AuthContext'
import {
  Alert,
  Badge,
  Btn,
  FINANCE_ROLES,
  Field,
  Loading,
  MANAGEMENT_ROLES,
  Modal,
  PAYMENT_STATUSES,
  PageHeader,
  Panel,
  SearchInput,
  Stat,
  Table,
  Td,
  Tr,
  btnSmall,
  fmtDate,
  inputCls,
  label,
  matchesName,
  money,
  useAction,
} from '../components/ui'

const emptyPayment = {
  clientId: '',
  investigationId: '',
  amount: '',
  method: '',
  terminalReference: '',
  status: 'PAYMENT_RECEIVED',
  notes: '',
}
const emptyInvoice = { clientId: '', investigationId: '', amount: '' }

export default function Finance() {
  const { user } = useAuth()
  const canSeeSummary = FINANCE_ROLES.includes(user?.role)
  const canManage = MANAGEMENT_ROLES.includes(user?.role) || user?.role === 'ACCOUNTS'
  const [period, setPeriod] = useState('daily')
  const [summary, setSummary] = useState(null)
  const [payments, setPayments] = useState([])
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [cases, setCases] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [showInvoiceForm, setShowInvoiceForm] = useState(false)
  const [form, setForm] = useState(emptyPayment)
  const [invoiceForm, setInvoiceForm] = useState(emptyInvoice)
  const [loadError, setLoadError] = useState('')
  const [listsLoading, setListsLoading] = useState(true)
  const [summaryLoading, setSummaryLoading] = useState(canSeeSummary)
  const [nameQ, setNameQ] = useState('')
  const action = useAction()
  const visiblePayments = payments.filter((p) =>
    matchesName(nameQ, p.client?.fullName, p.investigation?.reference, p.method)
  )
  const visibleInvoices = invoices.filter((i) =>
    matchesName(nameQ, i.client?.fullName, i.invoiceNumber, i.investigation?.reference)
  )
  const exportAction = useAction()

  async function loadLists() {
    const [p, i] = await Promise.all([api('/payments?limit=50'), api('/invoices?limit=50')])
    setPayments(p.data.payments)
    setInvoices(i.data.invoices)
  }

  async function loadSummary(per = period) {
    if (!canSeeSummary) return
    const res = await api(`/finance/summary?period=${per}`)
    setSummary(res.data)
  }

  useEffect(() => {
    setListsLoading(true)
    loadLists()
      .catch((err) => setLoadError(err.message))
      .finally(() => setListsLoading(false))
    api('/clients?limit=100').then((r) => setClients(r.data.clients)).catch(() => {})
    api('/investigations?limit=100').then((r) => setCases(r.data.investigations)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!canSeeSummary) return
    setSummaryLoading(true)
    loadSummary()
      .catch((err) => setLoadError(err.message))
      .finally(() => setSummaryLoading(false))
  }, [period, canSeeSummary])

  const clientCases = cases.filter((c) => !form.clientId || c.client?.id === form.clientId)
  const invoiceCases = cases.filter((c) => !invoiceForm.clientId || c.client?.id === invoiceForm.clientId)

  function closeForm() {
    setShowForm(false)
    setForm(emptyPayment)
    action.setError('')
  }

  function closeInvoiceForm() {
    setShowInvoiceForm(false)
    setInvoiceForm(emptyInvoice)
    action.setError('')
  }

  async function createPayment() {
    await action.run(async () => {
      await api('/payments', {
        method: 'POST',
        body: JSON.stringify({
          clientId: form.clientId,
          investigationId: form.investigationId || null,
          amount: Number(form.amount),
          method: form.method || null,
          terminalReference: form.terminalReference || null,
          status: form.status,
          notes: form.notes || null,
        }),
      })
      setForm(emptyPayment)
      setShowForm(false)
      await Promise.all([loadLists(), loadSummary()])
    }, 'Payment recorded')
  }

  async function createInvoice() {
    await action.run(async () => {
      await api('/invoices', {
        method: 'POST',
        body: JSON.stringify({
          clientId: invoiceForm.clientId || undefined,
          investigationId: invoiceForm.investigationId || undefined,
          amount: invoiceForm.amount ? Number(invoiceForm.amount) : undefined,
        }),
      })
      setInvoiceForm(emptyInvoice)
      setShowInvoiceForm(false)
      await Promise.all([loadLists(), loadSummary()])
    }, 'Invoice created')
  }

  async function removePayment(p) {
    if (!window.confirm(`Delete payment of ${money(p.amount)} for ${p.client?.fullName || 'client'}?`)) return
    await action.run(async () => {
      await api(`/payments/${p.id}`, { method: 'DELETE' })
      await Promise.all([loadLists(), loadSummary()])
    }, 'Payment deleted')
  }

  async function removeInvoice(inv) {
    if (!window.confirm(`Delete invoice ${inv.invoiceNumber}?`)) return
    await action.run(async () => {
      await api(`/invoices/${inv.id}`, { method: 'DELETE' })
      await Promise.all([loadLists(), loadSummary()])
    }, 'Invoice deleted')
  }

  async function invoiceStatus(inv, paymentStatus) {
    await action.run(async () => {
      await api(`/invoices/${inv.id}/payment-status`, { method: 'PATCH', body: JSON.stringify({ paymentStatus }) })
      await Promise.all([loadLists(), loadSummary()])
    })
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Finance" subtitle="Revenue, payments and invoices.">
        {canSeeSummary && (
          <>
            <Btn
              icon="export"
              variant="secondary"
              loading={exportAction.busy}
              onClick={() => exportAction.run(() => apiDownload('/finance/export?type=payments', 'payments.csv'))}
            >
              Export payments CSV
            </Btn>
            <Btn
              icon="export"
              variant="secondary"
              loading={exportAction.busy}
              onClick={() => exportAction.run(() => apiDownload('/finance/export?type=invoices', 'invoices.csv'))}
            >
              Export invoices CSV
            </Btn>
          </>
        )}
        <Btn icon="plus" variant="secondary" onClick={() => setShowInvoiceForm(true)}>
          Create invoice
        </Btn>
        <Btn icon="plus" onClick={() => setShowForm(true)}>
          Record payment
        </Btn>
      </PageHeader>
      <Alert error={loadError || exportAction.error} success={action.success} />

      {canSeeSummary && summaryLoading && !summary && (
        <Loading label="Loading finance summary…" size="lg" center />
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Stat label="Revenue today" value={money(summary.snapshot.today.total)} tone="green" />
            <Stat label="Revenue this week" value={money(summary.snapshot.week.total)} />
            <Stat label="Revenue this month" value={money(summary.snapshot.month.total)} />
            <Stat label={`Outstanding (${summary.outstandingInvoices.count} invoices)`} value={money(summary.outstandingInvoices.total)} tone="amber" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Panel
              title={`Revenue — ${money(summary.totalRevenue)} (${summary.paymentCount} payments)`}
              action={
                <select value={period} onChange={(e) => setPeriod(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 text-xs bg-white">
                  <option value="daily">Daily (30 days)</option>
                  <option value="weekly">Weekly (12 weeks)</option>
                  <option value="monthly">Monthly (12 months)</option>
                </select>
              }
            >
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="text-slate-500 border-b text-left">
                    <tr>
                      <th className="py-2 font-medium">Period</th>
                      <th className="py-2 font-medium">Payments</th>
                      <th className="py-2 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.revenue.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-3 text-slate-500">
                          No revenue in this range.
                        </td>
                      </tr>
                    )}
                    {[...summary.revenue].reverse().map((r) => (
                      <tr key={r.period} className="border-b border-slate-100">
                        <td className="py-2">{r.period}</td>
                        <td className="py-2">{r.count}</td>
                        <td className="py-2 text-right">{money(r.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel title="Revenue by service">
              <table className="w-full text-sm">
                <thead className="text-slate-500 border-b text-left">
                  <tr>
                    <th className="py-2 font-medium">Service</th>
                    <th className="py-2 font-medium">Payments</th>
                    <th className="py-2 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byService.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-3 text-slate-500">
                        No data.
                      </td>
                    </tr>
                  )}
                  {summary.byService.map((s) => (
                    <tr key={s.service} className="border-b border-slate-100">
                      <td className="py-2">{s.service}</td>
                      <td className="py-2">{s.count}</td>
                      <td className="py-2 text-right">{money(s.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-slate-500 mt-3">
                Refunds in range: {money(summary.refunds.total)} ({summary.refunds.count})
              </p>
            </Panel>
          </div>

          <Panel title="Outstanding invoices">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-slate-500 border-b">
                  <tr>
                    <th className="py-2 font-medium">Invoice</th>
                    <th className="py-2 font-medium">Client</th>
                    <th className="py-2 font-medium">Case</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.outstandingInvoices.invoices.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-3 text-slate-500">
                        Nothing outstanding.
                      </td>
                    </tr>
                  )}
                  {summary.outstandingInvoices.invoices.map((i) => (
                    <tr key={i.id} className="border-b border-slate-100">
                      <td className="py-2">{i.invoiceNumber}</td>
                      <td className="py-2">{i.client?.fullName}</td>
                      <td className="py-2">
                        {i.investigation ? (
                          <Link to={`/cases/${encodeURIComponent(i.investigation.reference)}`} className="hover:underline">
                            {i.investigation.reference}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2">
                        <Badge status={i.paymentStatus} />
                      </td>
                      <td className="py-2 text-right">{money(i.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}

      <Modal
        open={showForm}
        onClose={closeForm}
        title="Record payment"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon="plus" loading={action.busy} disabled={action.busy || !form.clientId || !form.amount} onClick={createPayment}>
              Save payment
            </Btn>
          </>
        }
      >
          <p className="text-xs text-slate-500 mb-3">Never enter card numbers — record the terminal reference only.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Client *">
              <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value, investigationId: '' })} className={inputCls}>
                <option value="">Select client…</option>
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
                {clientCases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.reference} — {c.client?.fullName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Amount (£) *">
              <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Method">
              <input value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Terminal reference">
              <input value={form.terminalReference} onChange={(e) => setForm({ ...form, terminalReference: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {label(s)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes" className="md:col-span-3">
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <div className="mt-4">
            <Alert error={action.error} />
          </div>
      </Modal>

      <Modal
        open={showInvoiceForm}
        onClose={closeInvoiceForm}
        title="Create invoice"
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeInvoiceForm}>Cancel</Btn>
            <Btn
              icon="plus"
              loading={action.busy}
              disabled={action.busy || (!invoiceForm.clientId && !invoiceForm.investigationId)}
              onClick={createInvoice}
            >
              Create invoice
            </Btn>
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Field label="Client">
            <select
              value={invoiceForm.clientId}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, clientId: e.target.value, investigationId: '' })}
              className={inputCls}
            >
              <option value="">Select client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Case">
            <select
              value={invoiceForm.investigationId}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, investigationId: e.target.value })}
              className={inputCls}
            >
              <option value="">Optional</option>
              {invoiceCases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.reference} — {c.client?.fullName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Amount (£)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={invoiceForm.amount}
              onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
              className={inputCls}
              placeholder="Uses case price if blank"
            />
          </Field>
        </div>
        <p className="mt-3 text-xs text-slate-500">Provide a client or case. Amount is optional when the case has an agreed/quoted price.</p>
        <div className="mt-4">
          <Alert error={action.error} />
        </div>
      </Modal>

      <SearchInput
        value={nameQ}
        onChange={(e) => setNameQ(e.target.value)}
        placeholder="Filter by client name…"
        className="w-full sm:max-w-sm"
      />

      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900">Recent payments</h3>
        <Table
          columns={['Date', 'Client', 'Case', 'Amount', 'Status', 'Method', 'Recorded by', '']}
          loading={listsLoading}
          isEmpty={visiblePayments.length === 0}
          empty={nameQ.trim() ? 'No payments match that name.' : 'No payments yet.'}
        >
          {visiblePayments.map((p) => (
            <Tr key={p.id}>
              <Td>{fmtDate(p.receivedAt)}</Td>
              <Td>
                <Link to={clientPath(p.client)} className="hover:underline">
                  {p.client.fullName}
                </Link>
              </Td>
              <Td>
                {p.investigation ? (
                  <Link to={`/cases/${encodeURIComponent(p.investigation.reference)}`} className="hover:underline">
                    {p.investigation.reference}
                  </Link>
                ) : (
                  '—'
                )}
              </Td>
              <Td>{money(p.amount)}</Td>
              <Td>
                <Badge status={p.status} />
              </Td>
              <Td>{p.method || '—'}</Td>
              <Td>{p.recordedBy ? `${p.recordedBy.firstName} ${p.recordedBy.lastName}` : '—'}</Td>
              <Td>
                {canManage && (
                  <Btn variant="small" className="text-red-700 border-red-200 hover:bg-red-50" loading={action.busy} disabled={action.busy} onClick={() => removePayment(p)}>
                    Delete
                  </Btn>
                )}
              </Td>
            </Tr>
          ))}
        </Table>
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900">Invoices</h3>
        <Alert error={action.error} />
        <Table
          columns={['Invoice', 'Date', 'Client', 'Case', 'Amount', 'Payment status', '']}
          loading={listsLoading}
          isEmpty={visibleInvoices.length === 0}
          empty={nameQ.trim() ? 'No invoices match that name.' : 'No invoices yet.'}
        >
          {visibleInvoices.map((i) => (
            <Tr key={i.id}>
              <Td className="font-medium text-slate-900">{i.invoiceNumber}</Td>
              <Td>{fmtDate(i.createdAt)}</Td>
              <Td>{i.client?.fullName}</Td>
              <Td>
                {i.investigation ? (
                  <Link to={`/cases/${encodeURIComponent(i.investigation.reference)}`} className="hover:underline">
                    {i.investigation.reference}
                  </Link>
                ) : (
                  '—'
                )}
              </Td>
              <Td>{money(i.amount)}</Td>
              <Td>
                <select value={i.paymentStatus} onChange={(e) => invoiceStatus(i, e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 text-xs bg-white">
                  {PAYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
              </Td>
              <Td>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => action.run(() => apiDownload(`/invoices/${i.id}/download`, `${i.invoiceNumber}.pdf`))} className={btnSmall}>
                    Download
                  </button>
                  {canManage && (
                    <Btn variant="small" className="text-red-700 border-red-200 hover:bg-red-50" loading={action.busy} disabled={action.busy} onClick={() => removeInvoice(i)}>
                      Delete
                    </Btn>
                  )}
                </div>
              </Td>
            </Tr>
          ))}
        </Table>
      </section>
    </div>
  )
}
