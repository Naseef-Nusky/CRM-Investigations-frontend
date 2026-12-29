import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import {
  Alert,
  Badge,
  Btn,
  Field,
  Modal,
  PageHeader,
  SearchInput,
  Table,
  Td,
  Tr,
  btnSecondary,
  btnSmall,
  inputCls,
  matchesName,
  money,
  numOrNull,
  useAction,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'

function parseList(value) {
  if (!value) return []
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function joinList(items) {
  return items.length ? items.join(', ') : null
}

function OptionListEditor({ label, items, onChange, placeholder = 'Add option…' }) {
  const [draft, setDraft] = useState('')

  function add() {
    const next = draft.trim()
    if (!next) return
    if (items.some((i) => i.toLowerCase() === next.toLowerCase())) {
      setDraft('')
      return
    }
    onChange([...items, next])
    setDraft('')
  }

  function remove(index) {
    onChange(items.filter((_, i) => i !== index))
  }

  return (
    <Field label={label}>
      <div className="space-y-2">
        {items.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {items.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${item}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
            placeholder={placeholder}
            className={inputCls}
          />
          <button type="button" onClick={add} disabled={!draft.trim()} className={btnSecondary}>
            Add
          </button>
        </div>
      </div>
    </Field>
  )
}

const emptyForm = {
  name: '',
  description: '',
  standardPrice: '',
  requiredForms: [],
  specialities: [],
  isActive: true,
}

export default function Services() {
  const { user } = useAuth()
  const canEdit = ['SUPER_ADMIN', 'MANAGEMENT'].includes(user?.role)
  const [services, setServices] = useState([])
  const [nameQ, setNameQ] = useState('')
  const [form, setForm] = useState(emptyForm)
  const visibleServices = services.filter((s) => matchesName(nameQ, s.name, s.description, s.specialities))
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const action = useAction()

  async function load() {
    const res = await api('/services?limit=200')
    setServices(res.data.services)
  }

  useEffect(() => {
    setLoading(true)
    load()
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function startCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  function startEdit(s) {
    setEditingId(s.id)
    setForm({
      name: s.name,
      description: s.description || '',
      standardPrice: s.standardPrice ?? '',
      requiredForms: parseList(s.requiredForms),
      specialities: parseList(s.specialities),
      isActive: s.isActive,
    })
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
    action.setError('')
  }

  async function save() {
    await action.run(async () => {
      const body = {
        name: form.name.trim(),
        description: form.description || null,
        standardPrice: numOrNull(form.standardPrice),
        requiredForms: joinList(form.requiredForms),
        specialities: joinList(form.specialities),
        isActive: form.isActive,
      }
      await api(editingId ? `/services/${editingId}` : '/services', {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      })
      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm)
      await load()
    })
  }

  async function toggleActive(s) {
    await action.run(async () => {
      await api(`/services/${s.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !s.isActive }) })
      await load()
    })
  }

  async function removeService(s) {
    const ok = window.confirm(
      `Remove “${s.name}”? If it is already used on cases it will be deactivated instead of deleted.`
    )
    if (!ok) return
    await action.run(async () => {
      await api(`/services/${s.id}`, { method: 'DELETE' })
      if (editingId === s.id) {
        setShowForm(false)
        setEditingId(null)
        setForm(emptyForm)
      }
      await load()
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Services" subtitle="Add, update, or remove investigation service options and pricing.">
        {canEdit && (
          <Btn icon="plus" onClick={startCreate}>
            Add service
          </Btn>
        )}
      </PageHeader>
      <Alert error={loadError || action.error} />

      <SearchInput
        value={nameQ}
        onChange={(e) => setNameQ(e.target.value)}
        placeholder="Filter by service name…"
        className="w-full sm:max-w-sm"
      />

      <Modal
        open={showForm}
        onClose={closeForm}
        title={editingId ? 'Update service' : 'Add service'}
        size="lg"
        footer={
          <>
            <Btn variant="secondary" onClick={closeForm}>Cancel</Btn>
            <Btn icon={editingId ? 'save' : 'plus'} loading={action.busy} disabled={action.busy || !form.name.trim()} onClick={save}>
              {action.busy ? 'Saving…' : editingId ? 'Update service' : 'Add service'}
            </Btn>
          </>
        }
      >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Name *">
              <input value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Standard price (£)">
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.standardPrice}
                onChange={(e) => set('standardPrice', e.target.value)}
                className={inputCls}
              />
            </Field>
            <OptionListEditor
              label="Required forms"
              items={form.requiredForms}
              onChange={(items) => set('requiredForms', items)}
              placeholder="e.g. Authority form"
            />
            <OptionListEditor
              label="Specialities"
              items={form.specialities}
              onChange={(items) => set('specialities', items)}
              placeholder="e.g. Surveillance"
            />
            <Field label="Description" className="md:col-span-2">
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                className={inputCls}
              />
            </Field>
            <label className="text-sm flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
              Active (shown in case / enquiry dropdowns)
            </label>
          </div>
          <div className="mt-4"><Alert error={action.error} /></div>
      </Modal>

      <Table
        columns={['Name', 'Price', 'Required forms', 'Specialities', 'Status', ...(canEdit ? [''] : [])]}
        loading={loading}
        isEmpty={visibleServices.length === 0}
        empty={nameQ.trim() ? 'No services match that name.' : 'No services yet. Add a service to use it on cases and enquiries.'}
      >
        {visibleServices.map((s) => (
          <Tr key={s.id}>
            <Td>
              <p className="font-medium text-slate-900">{s.name}</p>
              {s.description && <p className="text-xs text-slate-500 mt-0.5">{s.description}</p>}
            </Td>
            <Td>{money(s.standardPrice)}</Td>
            <Td>{s.requiredForms || '—'}</Td>
            <Td>{s.specialities || '—'}</Td>
            <Td>
              <Badge status={s.isActive ? 'ACTIVE' : 'INACTIVE'} tone={s.isActive ? 'green' : 'slate'} />
            </Td>
            {canEdit && (
              <Td className="whitespace-nowrap space-x-1">
                <button type="button" onClick={() => startEdit(s)} className={btnSmall}>
                  Edit
                </button>
                <button type="button" onClick={() => toggleActive(s)} className={btnSmall}>
                  {s.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button type="button" onClick={() => removeService(s)} className={`${btnSmall} text-red-700`}>
                  Remove
                </button>
              </Td>
            )}
          </Tr>
        ))}
      </Table>
      {!canEdit && <p className="text-xs text-slate-500">Only management can add, update, or remove services.</p>}
    </div>
  )
}
