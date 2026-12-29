import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { casePath } from '../lib/refs'
import {
  Alert,
  Badge,
  Btn,
  Loading,
  PageHeader,
  Table,
  Td,
  Tr,
  fmtDateTime,
  label,
  useAction,
} from '../components/ui'

export default function Notifications() {
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [filter, setFilter] = useState('all')
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const action = useAction()

  async function load(nextFilter = filter) {
    const q = nextFilter === 'unread' ? '?unread=true&limit=100' : '?limit=100'
    const res = await api(`/notifications${q}`)
    setItems(res.data.notifications || [])
    setUnreadCount(res.data.unreadCount || 0)
  }

  useEffect(() => {
    setLoading(true)
    load()
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [filter])

  async function markRead(n) {
    if (n.readAt) return
    await action.run(async () => {
      await api(`/notifications/${n.id}/read`, { method: 'POST' })
      await load()
    })
  }

  async function markAllRead() {
    await action.run(async () => {
      await api('/notifications/read-all', { method: 'POST' })
      await load()
    }, 'All notifications marked read')
  }

  if (loading && !items.length && !loadError) {
    return <Loading label="Loading notifications…" size="lg" center />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle={
          unreadCount > 0
            ? `${unreadCount} unread · case assignments, instructions and reminders`
            : 'Case assignments, instructions and reminders'
        }
      >
        {unreadCount > 0 && (
          <Btn variant="secondary" loading={action.busy} disabled={action.busy} onClick={markAllRead}>
            Mark all read
          </Btn>
        )}
      </PageHeader>

      <Alert error={loadError || action.error} success={action.success} />

      <div className="flex flex-wrap gap-2">
        {[
          ['all', 'All'],
          ['unread', 'Unread'],
        ].map(([key, text]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              filter === key
                ? 'border-[var(--crm-accent)] bg-[#e6f7fb] text-[var(--crm-accent-strong)] font-medium'
                : 'border-[var(--crm-border)] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {text}
            {key === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
          </button>
        ))}
      </div>

      <Table
        columns={['Status', 'Notification', 'Type', 'Case', 'When', '']}
        loading={loading}
        isEmpty={items.length === 0}
        empty={filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}
      >
        {items.map((n) => (
          <Tr key={n.id} className={n.readAt ? '' : 'bg-[#f7fcfe]'}>
            <Td>
              <Badge status={n.readAt ? 'READ' : 'UNREAD'} tone={n.readAt ? 'slate' : 'sky'} />
            </Td>
            <Td>
              <p className={`text-sm ${n.readAt ? 'font-medium text-slate-800' : 'font-semibold text-slate-900'}`}>
                {n.title}
              </p>
              {n.body && <p className="mt-0.5 text-xs text-slate-500 whitespace-pre-wrap">{n.body}</p>}
            </Td>
            <Td>{label(n.type)}</Td>
            <Td>
              {n.investigation ? (
                <Link to={casePath(n.investigation)} className="hover:underline text-[var(--crm-accent-strong)]">
                  {n.investigation.reference}
                </Link>
              ) : (
                '—'
              )}
            </Td>
            <Td>{fmtDateTime(n.createdAt)}</Td>
            <Td>
              {!n.readAt && (
                <Btn variant="small" loading={action.busy} disabled={action.busy} onClick={() => markRead(n)}>
                  Mark read
                </Btn>
              )}
            </Td>
          </Tr>
        ))}
      </Table>
    </div>
  )
}
