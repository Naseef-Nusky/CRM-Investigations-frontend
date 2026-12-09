import { NavLink } from 'react-router-dom'

function TabIcon({ name, active }) {
  const stroke = active ? 'currentColor' : 'currentColor'
  const common = 'w-6 h-6'
  switch (name) {
    case 'home':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z" />
        </svg>
      )
    case 'clients':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20a8 8 0 0116 0" />
        </svg>
      )
    case 'cases':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <path d="M4 7h16v12H4V7zm4-3h8v3H8V4z" />
        </svg>
      )
    case 'calls':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <path d="M6.5 3.5l3 1.5-1.5 3A14 14 0 0016 17l3-1.5 1.5 3-2 2A17 17 0 014.5 7l2-3.5z" />
        </svg>
      )
    default:
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.8">
          <circle cx="6" cy="12" r="1.5" fill="currentColor" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          <circle cx="18" cy="12" r="1.5" fill="currentColor" />
        </svg>
      )
  }
}

const STAFF_TABS = [
  { id: 'home', label: 'Home', to: '/', end: true, icon: 'home' },
  { id: 'clients', label: 'Clients', to: '/clients', icon: 'clients' },
  { id: 'cases', label: 'Cases', to: '/cases', icon: 'cases' },
  { id: 'calls', label: 'Calls', to: '/calls', icon: 'calls' },
]

const INVESTIGATOR_TABS = [
  { id: 'home', label: 'Home', to: '/', end: true, icon: 'home' },
  { id: 'cases', label: 'Cases', to: '/cases', icon: 'cases' },
]

export default function MobileTabBar({ moreActive, onMore, role }) {
  const tabs = role === 'INVESTIGATOR' ? INVESTIGATOR_TABS : STAFF_TABS
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--crm-border)] bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className={`grid h-[3.75rem] ${role === 'INVESTIGATOR' ? 'grid-cols-3' : 'grid-cols-5'}`}>
        {tabs.map((tab) => (
          <NavLink
            key={tab.id}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                isActive ? 'text-[var(--crm-accent-strong)]' : 'text-[var(--crm-muted)]'
              }`
            }
          >
            <TabIcon name={tab.icon} />
            <span>{tab.label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={onMore}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            moreActive ? 'text-[var(--crm-accent-strong)]' : 'text-[var(--crm-muted)]'
          }`}
        >
          <TabIcon name="more" active={moreActive} />
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
