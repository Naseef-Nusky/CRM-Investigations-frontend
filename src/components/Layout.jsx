import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageMetaProvider, usePageMeta } from '../context/PageMetaContext'
import { api } from '../lib/api'
import { casePath, clientPath, isCaseRef, isClientRef, isOpaqueId } from '../lib/refs'
import MobileTabBar from './MobileTabBar'
import NotificationBell from './NotificationBell'
import { FieldIcon, Loading } from './ui'

function Icon({ name }) {
  const common = 'w-5 h-5'
  switch (name) {
    case 'dashboard':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 13h7V4H4v9zm9 7h7V4h-7v16zM4 20h7v-5H4v5z" />
        </svg>
      )
    case 'clients':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20a8 8 0 0116 0" />
        </svg>
      )
    case 'calls':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M6.5 3.5l3 1.5-1.5 3A14 14 0 0016 17l3-1.5 1.5 3-2 2A17 17 0 014.5 7l2-3.5z" />
        </svg>
      )
    case 'cases':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 7h16v12H4V7zm4-3h8v3H8V4z" />
        </svg>
      )
    case 'quotes':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 7h10v2H7V7zm0 4h10v2H7v-2zm0 4h6v2H7v-2zM5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
        </svg>
      )
    case 'investigators':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="6" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      )
    case 'finance':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 19V5m0 14h16M8 15V9m4 6V7m4 8v-4" />
        </svg>
      )
    case 'comms':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 6h16v12H4V6zm0 0l8 7 8-7" />
        </svg>
      )
    default:
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v2m0 14v2m9-9h-2M5 12H3m14.5-6.5L16 7M8 16l-1.5 1.5M16 16l1.5 1.5M8 8L6.5 6.5" />
        </svg>
      )
  }
}

const ALL_MODULES = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    to: '/',
    end: true,
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS', 'INVESTIGATOR'],
    lists: [
      { label: 'Overview', to: '/' },
      { label: 'Notifications', to: '/notifications' },
      { label: 'Reminders due', to: '/reminders', roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS'] },
    ],
  },
  {
    id: 'clients',
    label: 'Clients',
    to: '/clients',
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS'],
    lists: [
      { label: 'All clients', to: '/clients' },
      { label: 'New enquiry', to: '/enquiries' },
    ],
  },
  {
    id: 'calls',
    label: 'Calls',
    to: '/calls',
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS'],
    lists: [
      { label: 'Call log', to: '/calls' },
      { label: 'Callbacks', to: '/calls?callbacks=true' },
      { label: 'Enquiries', to: '/enquiries' },
    ],
  },
  {
    id: 'cases',
    label: 'Cases',
    to: '/cases',
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS', 'INVESTIGATOR'],
    lists: [
      { label: 'All cases', to: '/cases' },
      { label: 'Ready for allocation', to: '/cases?status=READY_FOR_ALLOCATION', roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN'] },
      { label: 'In progress', to: '/cases?status=IN_PROGRESS' },
      { label: 'Management review', to: '/cases?status=MANAGEMENT_REVIEW', roles: ['SUPER_ADMIN', 'MANAGEMENT'] },
    ],
  },
  {
    id: 'quotes',
    label: 'Quotes',
    to: '/quotations',
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS'],
    lists: [
      { label: 'Quotations', to: '/quotations' },
      { label: 'Services', to: '/services' },
    ],
  },
  {
    id: 'investigators',
    label: 'Investigators',
    to: '/investigators',
    roles: ['SUPER_ADMIN', 'MANAGEMENT'],
    lists: [{ label: 'Investigator directory', to: '/investigators' }],
  },
  {
    id: 'finance',
    label: 'Finance',
    to: '/finance',
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'ACCOUNTS'],
    lists: [{ label: 'Payments & invoices', to: '/finance' }],
  },
  {
    id: 'comms',
    label: 'Comms',
    to: '/emails',
    roles: ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS'],
    lists: [
      { label: 'Emails', to: '/emails' },
      { label: 'Reminders', to: '/reminders' },
      { label: 'Notifications', to: '/notifications' },
    ],
  },
  {
    id: 'settings',
    label: 'Configuration',
    to: '/settings',
    roles: ['SUPER_ADMIN', 'MANAGEMENT'],
    lists: [
      { label: 'Settings', to: '/settings' },
      { label: 'Services catalogue', to: '/services' },
    ],
  },
]

function modulesForRole(role) {
  return ALL_MODULES.filter((m) => !m.roles || m.roles.includes(role)).map((m) => ({
    ...m,
    lists: (m.lists || []).filter((l) => !l.roles || l.roles.includes(role)),
  }))
}

function matchModule(pathname, modules) {
  const list = modules || ALL_MODULES
  if (pathname === '/') return list[0] || ALL_MODULES[0]
  const hit = list.find((m) => m.to !== '/' && pathname.startsWith(m.to))
  if (hit) return hit
  if (pathname.startsWith('/enquiries')) return list.find((m) => m.id === 'calls') || list[0]
  if (pathname.startsWith('/services')) return list.find((m) => m.id === 'quotes') || list[0]
  if (pathname.startsWith('/reminders')) return list.find((m) => m.id === 'comms') || list[0]
  if (pathname.startsWith('/notifications')) {
    return list.find((m) => m.id === 'comms') || list.find((m) => m.id === 'dashboard') || list[0]
  }
  return list[0] || ALL_MODULES[0]
}

function breadcrumb(pathname, crumb) {
  if (pathname === '/') return 'Dashboard'
  const parts = pathname.split('/').filter(Boolean)
  return parts
    .map((p, index) => {
      const decoded = decodeURIComponent(p)
      if (isClientRef(decoded) || isCaseRef(decoded)) return decoded.toUpperCase()
      // Never show raw database ids in the header (e.g. cmxeeke1m0022u5el9pgr60p4)
      if (isOpaqueId(decoded)) {
        if (crumb) return crumb
        if (parts[0] === 'clients') return 'Client'
        if (parts[0] === 'cases') return 'Case'
        return 'Detail'
      }
      if (index === parts.length - 1 && crumb && (parts[0] === 'clients' || parts[0] === 'cases')) {
        return crumb
      }
      return decoded
        .replace(/-/g, ' ')
        .replace(/^./, (c) => c.toUpperCase())
    })
    .join(' › ')
}

function LayoutShell() {
  const { user, logout } = useAuth()
  const { crumb } = usePageMeta()
  const navigate = useNavigate()
  const location = useLocation()
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [searching, setSearching] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)

  const modules = useMemo(() => modulesForRole(user?.role), [user?.role])
  const active = useMemo(() => matchModule(location.pathname, modules), [location.pathname, modules])
  const crumbs = useMemo(() => breadcrumb(location.pathname, crumb), [location.pathname, crumb])
  const canGlobalSearch = user?.role !== 'INVESTIGATOR'

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  async function runSearch(e) {
    e.preventDefault()
    if (q.trim().length < 2) {
      setResults(null)
      return
    }
    setSearching(true)
    try {
      const res = await api(`/dashboard/search?q=${encodeURIComponent(q.trim())}`)
      setResults(res.data)
    } catch {
      setResults({ clients: [], investigations: [], calls: [] })
    } finally {
      setSearching(false)
    }
  }

  const primaryMobile = ['dashboard', 'clients', 'cases', 'calls'].includes(active?.id)
  const moreActive = mobileNav || (!primaryMobile && active?.id)

  return (
    <div
      className="h-[100dvh] overflow-hidden flex bg-[var(--crm-bg)] text-[var(--crm-text)]"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <aside className="hidden md:flex h-full w-16 shrink-0 flex-col bg-[var(--crm-rail)] text-slate-200">
        <div className="h-14 shrink-0 flex items-center justify-center border-b border-white/10">
          <span className="h-8 w-8 rounded-full bg-[var(--crm-accent)] text-[var(--crm-rail)] text-xs font-bold flex items-center justify-center">
            IC
          </span>
        </div>
        <nav className="min-h-0 flex-1 py-2 space-y-1 overflow-y-auto">
          {modules.map((m) => {
            const isActive = active?.id === m.id
            return (
              <NavLink
                key={m.id}
                to={m.to}
                end={m.end}
                title={m.label}
                className={`mx-1.5 flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[10px] leading-tight ${
                  isActive
                    ? 'bg-[var(--crm-accent)] text-[var(--crm-rail)] font-semibold'
                    : 'text-slate-300 hover:bg-[var(--crm-rail-hover)] hover:text-white'
                }`}
              >
                <Icon name={m.id} />
                <span className="truncate max-w-full px-0.5 text-center">{m.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>

      <aside className="hidden lg:flex h-full w-56 shrink-0 flex-col border-r border-[var(--crm-border)] bg-white">
        <div className="shrink-0 px-4 py-4 border-b border-[var(--crm-border)]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--crm-muted)]">
            {user?.organization?.name || 'Investigators CRM'}
          </p>
          <h1 className="text-base font-semibold mt-1">{active?.label || 'Workspace'}</h1>
          {user?.organization?.status === 'TRIAL' && user?.organization?.trialEndsAt && (
            <p className="text-[11px] text-amber-700 mt-1">
              Trial ends {new Date(user.organization.trialEndsAt).toLocaleDateString('en-GB')}
            </p>
          )}
        </div>
        {canGlobalSearch && (
        <div className="shrink-0 px-3 py-3 border-b border-[var(--crm-border)]">
          <form onSubmit={runSearch} className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex w-8 items-center justify-center text-[var(--crm-muted)]">
              <FieldIcon name="search" className="w-3.5 h-3.5" />
            </span>
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                if (e.target.value.trim().length < 2) setResults(null)
              }}
              placeholder={`Search ${active?.label?.toLowerCase() || 'CRM'}…`}
              className="w-full rounded border border-[var(--crm-border)] bg-[var(--crm-bg)] pl-8 pr-2.5 py-1.5 text-sm"
            />
          </form>
        </div>
        )}
        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          {(active?.lists || []).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-[#e6f7fb] text-[var(--crm-accent-strong)] font-medium'
                    : 'text-[var(--crm-muted)] hover:bg-[var(--crm-bg)] hover:text-[var(--crm-text)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="shrink-0 border-t border-[var(--crm-border)] px-4 py-3 text-sm">
          <p className="font-medium truncate">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-xs text-[var(--crm-muted)] mt-0.5">{user?.role?.replaceAll('_', ' ')}</p>
          <button type="button" onClick={handleLogout} className="mt-2 text-xs text-[var(--crm-accent-strong)] underline">
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
        <header className="min-h-14 shrink-0 border-b border-[var(--crm-border)] bg-white/95 backdrop-blur-md flex items-center gap-2 sm:gap-3 px-3 md:px-4 sticky top-0 z-20">
          <div className="min-w-0 flex-1">
            <p className="hidden md:block text-xs text-[var(--crm-muted)] truncate">
              Investigators CRM › {crumbs}
            </p>
            <p className="text-[15px] md:text-sm font-semibold truncate">
              <span className="lg:hidden">{active?.label}</span>
              <span className="hidden lg:inline">{crumbs}</span>
            </p>
            <p className="md:hidden text-[11px] text-[var(--crm-muted)] truncate">
              {user?.organization?.name || 'Investigators CRM'}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 items-center justify-end gap-2 sm:gap-3">
            <NotificationBell />
            <Link
              to="/calls"
              className="hidden sm:inline-flex h-9 items-center justify-center rounded-full bg-[var(--crm-accent)] hover:bg-[var(--crm-accent-strong)] text-white text-sm font-medium px-4"
            >
              New Call
            </Link>
            <Link
              to="/cases"
              className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--crm-border)] bg-white text-sm font-medium px-4 hover:bg-[var(--crm-bg)] active:scale-[0.98]"
            >
              <span className="sm:hidden">+ Case</span>
              <span className="hidden sm:inline">+ New Case</span>
            </Link>
          </div>
        </header>

        {mobileNav && (
          <div className="lg:hidden fixed inset-0 z-40">
            <button
              type="button"
              className="absolute inset-0 bg-black/40"
              aria-label="Close navigation"
              onClick={() => setMobileNav(false)}
            />
            <div className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] bg-white shadow-xl flex flex-col">
              <div className="h-14 shrink-0 border-b border-[var(--crm-border)] px-4 flex items-center justify-between">
                <p className="text-sm font-semibold">Navigation</p>
                <button
                  type="button"
                  className="rounded border border-[var(--crm-border)] px-2.5 py-1 text-sm"
                  onClick={() => setMobileNav(false)}
                >
                  Close
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="px-3 py-3 border-b border-[var(--crm-border)] md:hidden space-y-1">
                  <p className="px-1 mb-1 text-[10px] uppercase tracking-[0.16em] text-[var(--crm-muted)]">Modules</p>
                  {modules.map((m) => (
                    <NavLink
                      key={m.id}
                      to={m.to}
                      end={m.end}
                      onClick={() => setMobileNav(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2 rounded px-3 py-2 text-sm ${
                          isActive ? 'bg-[#e6f7fb] text-[var(--crm-accent-strong)]' : 'text-[var(--crm-text)]'
                        }`
                      }
                    >
                      <Icon name={m.id} />
                      {m.label}
                    </NavLink>
                  ))}
                </div>

                <div className="px-3 py-3 space-y-2">
                  <p className="px-1 text-[10px] uppercase tracking-[0.16em] text-[var(--crm-muted)]">
                    {active?.label || 'Workspace'}
                  </p>
                  <form onSubmit={runSearch} className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex w-8 items-center justify-center text-[var(--crm-muted)]">
                      <FieldIcon name="search" className="w-3.5 h-3.5" />
                    </span>
                    <input
                      value={q}
                      onChange={(e) => {
                        setQ(e.target.value)
                        if (e.target.value.trim().length < 2) setResults(null)
                      }}
                      placeholder={`Search ${active?.label?.toLowerCase() || 'CRM'}…`}
                      className="w-full rounded border border-[var(--crm-border)] bg-[var(--crm-bg)] pl-8 pr-2.5 py-1.5 text-sm"
                    />
                  </form>
                  <div className="space-y-0.5">
                    {(active?.lists || []).map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileNav(false)}
                        className={({ isActive }) =>
                          `block rounded px-3 py-2 text-sm ${
                            isActive
                              ? 'bg-[#e6f7fb] text-[var(--crm-accent-strong)] font-medium'
                              : 'text-[var(--crm-muted)] hover:bg-[var(--crm-bg)] hover:text-[var(--crm-text)]'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full text-left px-3 py-2 text-sm text-[var(--crm-accent-strong)]"
                  >
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-y-auto relative overscroll-y-contain pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          {results && (
            <div className="absolute z-20 left-4 right-4 top-2 md:left-6 md:right-auto md:w-[28rem] bg-white border border-[var(--crm-border)] rounded-lg p-3 text-sm max-h-80 overflow-auto shadow-lg">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs uppercase text-[var(--crm-muted)]">Search results</p>
                <button type="button" className="text-xs underline" onClick={() => setResults(null)}>
                  Close
                </button>
              </div>
              {(results.clients || []).map((c) => (
                <Link
                  key={c.id}
                  to={clientPath(c)}
                  onClick={() => setResults(null)}
                  className="block py-1.5 hover:underline"
                >
                  {c.reference ? `${c.reference} · ` : ''}
                  {c.fullName} · {c.telephone || c.email || '—'}
                </Link>
              ))}
              {(results.investigations || []).map((i) => (
                <Link
                  key={i.id}
                  to={casePath(i)}
                  onClick={() => setResults(null)}
                  className="block py-1.5 hover:underline"
                >
                  {i.reference} · {i.client?.fullName} · {i.status}
                </Link>
              ))}
              {(results.calls || []).map((c) => (
                <Link
                  key={c.id}
                  to="/calls"
                  onClick={() => setResults(null)}
                  className="block py-1.5 hover:underline"
                >
                  Call · {c.personSpokenTo || c.telephone || '—'}
                  {c.client?.fullName ? ` · ${c.client.fullName}` : ''}
                </Link>
              ))}
              {searching && <Loading label="Searching…" size="sm" className="text-[var(--crm-muted)]" />}
            </div>
          )}
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6">
            <Outlet />
          </div>
        </main>

        <MobileTabBar moreActive={Boolean(moreActive)} onMore={() => setMobileNav(true)} role={user?.role} />
      </div>
    </div>
  )
}

export default function Layout() {
  return (
    <PageMetaProvider>
      <LayoutShell />
    </PageMetaProvider>
  )
}
