import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { casePath } from '../lib/refs'
import { fmtDateTime } from './ui'

function BellIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M6 9a6 6 0 0112 0c0 7 3 7 3 9H3c0-2 3-2 3-9z" />
      <path d="M10 20a2 2 0 004 0" />
    </svg>
  )
}

export default function NotificationBell() {
  const navigate = useNavigate()
  const rootRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api('/notifications?limit=8')
      setItems(res.data.notifications || [])
      setUnreadCount(res.data.unreadCount || 0)
    } catch {
      // Keep last known state if poll fails
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(load, 60000)
    return () => clearInterval(id)
  }, [load])

  useEffect(() => {
    if (!open) return undefined
    function onDocClick(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function markRead(n) {
    if (!n.readAt) {
      try {
        await api(`/notifications/${n.id}/read`, { method: 'POST' })
        setItems((prev) =>
          prev.map((item) => (item.id === n.id ? { ...item, readAt: new Date().toISOString() } : item))
        )
        setUnreadCount((c) => Math.max(0, c - 1))
      } catch {
        // ignore
      }
    }
    setOpen(false)
    if (n.investigation) {
      navigate(casePath(n.investigation))
    } else {
      navigate('/notifications')
    }
  }

  async function markAllRead() {
    try {
      await api('/notifications/read-all', { method: 'POST' })
      setItems((prev) => prev.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })))
      setUnreadCount(0)
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        aria-label={unreadCount ? `${unreadCount} unread notifications` : 'Notifications'}
        aria-expanded={open}
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) load()
        }}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--crm-border)] bg-white text-[var(--crm-muted)] hover:bg-[var(--crm-bg)] hover:text-[var(--crm-text)]"
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-[var(--crm-border)] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--crm-border)] px-3 py-2.5">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-[var(--crm-accent-strong)] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-[var(--crm-muted)]">Loading…</p>
            )}
            {!loading && items.length === 0 && (
              <p className="px-3 py-6 text-center text-sm text-[var(--crm-muted)]">No notifications yet.</p>
            )}
            {items.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => markRead(n)}
                className={`block w-full border-b border-slate-100 px-3 py-2.5 text-left hover:bg-[var(--crm-bg)] ${
                  n.readAt ? 'bg-white' : 'bg-[#eef9fc]'
                }`}
              >
                <p className={`text-sm ${n.readAt ? 'font-medium text-slate-800' : 'font-semibold text-slate-900'}`}>
                  {n.title}
                </p>
                {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-[var(--crm-muted)]">{n.body}</p>}
                <p className="mt-1 text-[11px] text-slate-400">
                  {fmtDateTime(n.createdAt)}
                  {n.investigation?.reference ? ` · ${n.investigation.reference}` : ''}
                </p>
              </button>
            ))}
          </div>
          <div className="border-t border-[var(--crm-border)] bg-slate-50 px-3 py-2">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="block text-center text-xs font-medium text-[var(--crm-accent-strong)] hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
