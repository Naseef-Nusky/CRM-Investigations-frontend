import { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'

export const inputCls =
  'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400'
export const btnPrimary =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[var(--crm-accent)] text-white px-4 text-sm disabled:opacity-60 hover:bg-[var(--crm-accent-strong)]'
export const btnSecondary =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-60'
export const btnSmall =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-60'
export const btnDark =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-slate-900 text-white px-4 text-sm disabled:opacity-60 hover:bg-slate-800'
export const btnDanger =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-red-200 bg-white px-4 text-sm text-red-700 hover:bg-red-50 disabled:opacity-60'

export const CASE_STATUSES = [
  'NEW_ENQUIRY',
  'QUOTED',
  'AWAITING_PAYMENT',
  'AWAITING_DOCUMENTS',
  'UNDER_VERIFICATION',
  'READY_FOR_ALLOCATION',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_REPORT',
  'MANAGEMENT_REVIEW',
  'AMENDMENTS_REQUIRED',
  'REPORT_APPROVED',
  'REPORT_SENT',
  'COMPLETED',
  'CANCELLED',
]

export const PAYMENT_STATUSES = [
  'AWAITING_PAYMENT',
  'PAYMENT_RECEIVED',
  'PART_PAYMENT',
  'OUTSTANDING_BALANCE',
  'REFUND',
  'CANCELLED',
]

export const MANAGEMENT_ROLES = ['SUPER_ADMIN', 'MANAGEMENT']
export const FINANCE_ROLES = ['SUPER_ADMIN', 'MANAGEMENT', 'ACCOUNTS']

const tones = {
  slate: 'bg-slate-100 text-slate-700',
  sky: 'bg-sky-100 text-sky-800',
  amber: 'bg-amber-100 text-amber-800',
  green: 'bg-emerald-100 text-emerald-800',
  red: 'bg-red-100 text-red-800',
  violet: 'bg-violet-100 text-violet-800',
}

const statusTone = {
  // cases
  NEW_ENQUIRY: 'sky',
  QUOTED: 'sky',
  AWAITING_PAYMENT: 'amber',
  AWAITING_DOCUMENTS: 'amber',
  UNDER_VERIFICATION: 'amber',
  READY_FOR_ALLOCATION: 'violet',
  ASSIGNED: 'violet',
  IN_PROGRESS: 'sky',
  AWAITING_REPORT: 'amber',
  MANAGEMENT_REVIEW: 'violet',
  AMENDMENTS_REQUIRED: 'red',
  REPORT_APPROVED: 'green',
  REPORT_SENT: 'green',
  COMPLETED: 'green',
  CANCELLED: 'red',
  // payments / invoices
  PAYMENT_RECEIVED: 'green',
  PART_PAYMENT: 'amber',
  OUTSTANDING_BALANCE: 'red',
  REFUND: 'red',
  // quotations
  ISSUED: 'sky',
  ACCEPTED: 'green',
  DECLINED: 'red',
  EXPIRED: 'slate',
  // checklist
  OUTSTANDING: 'amber',
  RECEIVED: 'sky',
  UNDER_REVIEW: 'violet',
  VERIFIED: 'green',
  NOT_APPLICABLE: 'slate',
  // reports
  DRAFT: 'slate',
  SUBMITTED: 'violet',
  SENT: 'green',
  APPROVED: 'green',
}

export function label(value) {
  return value ? String(value).replaceAll('_', ' ') : '—'
}

export function Badge({ status, tone }) {
  const t = tone || statusTone[status] || 'slate'
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${tones[t]}`}>
      {label(status)}
    </span>
  )
}

export function money(value) {
  if (value === null || value === undefined || value === '') return '—'
  return `£${Number(value).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const contactLinkCls = 'text-[var(--crm-accent-strong)] hover:underline'

export function telHref(value) {
  if (!value) return null
  const cleaned = String(value).trim().replace(/[^\d+]/g, '')
  return cleaned ? `tel:${cleaned}` : null
}

export function EmailLink({ value, empty = '—', className = contactLinkCls }) {
  if (!value) return empty
  return (
    <a href={`mailto:${String(value).trim()}`} className={className} onClick={(e) => e.stopPropagation()}>
      {value}
    </a>
  )
}

export function PhoneLink({ value, empty = '—', className = contactLinkCls }) {
  if (!value) return empty
  const href = telHref(value)
  if (!href) return value
  return (
    <a href={href} className={className} onClick={(e) => e.stopPropagation()}>
      {value}
    </a>
  )
}

export function fmtDate(value) {
  return value ? new Date(value).toLocaleDateString('en-GB') : '—'
}

export function fmtDateTime(value) {
  return value ? new Date(value).toLocaleString('en-GB') : '—'
}

export function toInputDateTime(value) {
  if (!value) return ''
  const d = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function toIso(value) {
  return value ? new Date(value).toISOString() : null
}

export function numOrNull(value) {
  return value === '' || value === null || value === undefined ? null : Number(value)
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-sm text-slate-600 mt-1">{subtitle}</p>}
      </div>
      {children && (
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{children}</div>
      )}
    </div>
  )
}

export function Panel({ title, action, children, className = '' }) {
  return (
    <section className={`bg-white border border-slate-200 rounded-lg p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Spinner({ className = 'w-4 h-4' }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
      <path
        d="M21 12a9 9 0 00-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Loading({ label = 'Loading…', className = '', size = 'md', center = false }) {
  const iconSize = size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-5 h-5'
  return (
    <div
      className={
        center
          ? `flex w-full min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-600 ${className}`
          : `inline-flex items-center gap-2 text-slate-600 ${className}`
      }
      role="status"
      aria-live="polite"
    >
      <Spinner className={`${iconSize} text-[var(--crm-accent)]`} />
      {label ? <span className={`text-sm ${center ? 'text-center' : ''}`}>{label}</span> : null}
    </div>
  )
}

export function FieldIcon({ name, className = 'w-4 h-4' }) {
  const props = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  switch (name) {
    case 'building':
      return (
        <svg {...props}>
          <path d="M4 20h16M6 20V6l6-3 6 3v14M10 9h.01M14 9h.01M10 13h.01M14 13h.01M10 17h.01M14 17h.01" />
        </svg>
      )
    case 'store':
      return (
        <svg {...props}>
          <path d="M4 9l1.5-5h13L20 9M4 9h16v11H4V9zm4 4h8" />
        </svg>
      )
    case 'mail':
      return (
        <svg {...props}>
          <path d="M4 6h16v12H4V6zm0 0l8 7 8-7" />
        </svg>
      )
    case 'phone':
      return (
        <svg {...props}>
          <path d="M6.5 3.5l3 1.5-1.5 3A14 14 0 0016 17l3-1.5 1.5 3-2 2A17 17 0 014.5 7l2-3.5z" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
        </svg>
      )
    case 'map':
      return (
        <svg {...props}>
          <path d="M9 4l6 2 5-2v14l-5 2-6-2-5 2V6l5-2zM9 4v14M15 6v14" />
        </svg>
      )
    case 'pin':
      return (
        <svg {...props}>
          <path d="M12 21s7-5.2 7-11a7 7 0 10-14 0c0 5.8 7 11 7 11z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      )
    case 'hash':
      return (
        <svg {...props}>
          <path d="M9 4l-2 16M17 4l-2 16M4 9h16M3 15h16" />
        </svg>
      )
    case 'badge':
      return (
        <svg {...props}>
          <path d="M12 3l2.2 2.2L17 5l.8 2.8L20 10l-2.2 2.2L18 15l-2.8.8L12 19l-3.2-2.2L6 15l-.8-2.8L3 10l2.2-2.2L6 5l2.8-.8L12 3z" />
        </svg>
      )
    case 'user':
      return (
        <svg {...props}>
          <path d="M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 20a8 8 0 0116 0" />
        </svg>
      )
    case 'users':
      return (
        <svg {...props}>
          <path d="M16 11a3.5 3.5 0 10-7 0 3.5 3.5 0 007 0zM3.5 20a7 7 0 0111.5-5.4M17 13a3 3 0 012.5 4.7" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...props}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 018 0v3" />
        </svg>
      )
    case 'eye':
      return (
        <svg {...props}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )
    case 'eyeOff':
      return (
        <svg {...props}>
          <path d="M3 3l18 18M10.6 10.6A3 3 0 0012 15a3 3 0 002.4-4.4M9.9 5.2A10.4 10.4 0 0112 5c6.5 0 10 7 10 7a17.3 17.3 0 01-3.4 4.3M6.1 6.1A17.4 17.4 0 002 12s3.5 7 10 7a10.6 10.6 0 004.4-.9" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...props}>
          <path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z" />
        </svg>
      )
    case 'calendar':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      )
    case 'money':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v10M9.5 9.5c.7-1 1.9-1.5 3-1.5 1.7 0 3 1 3 2.5S14.2 13 12.5 13 9.5 14 9.5 15.5c0 1.4 1.4 2.5 3.2 2.5 1.2 0 2.3-.5 3-1.4" />
        </svg>
      )
    case 'note':
      return (
        <svg {...props}>
          <path d="M7 3h8l4 4v14H7V3z" />
          <path d="M15 3v4h4M9 12h6M9 16h6" />
        </svg>
      )
    case 'case':
      return (
        <svg {...props}>
          <path d="M4 7h16v12H4V7zm4-3h8v3H8V4z" />
        </svg>
      )
    case 'service':
      return (
        <svg {...props}>
          <path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5z" />
        </svg>
      )
    case 'status':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12l2.5 2.5L16 9" />
        </svg>
      )
    case 'link':
      return (
        <svg {...props}>
          <path d="M10 14a4 4 0 005.7.3l2-2a4 4 0 00-5.7-5.6l-1.1 1" />
          <path d="M14 10a4 4 0 00-5.7-.3l-2 2a4 4 0 005.7 5.6l1.1-1" />
        </svg>
      )
    case 'slug':
      return (
        <svg {...props}>
          <path d="M7 8h4a3 3 0 010 6H9v3M13 16h4a3 3 0 000-6h-2" />
        </svg>
      )
    case 'language':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.8 2.5 15.2 0 18M12 3c-2.5 2.8-2.5 15.2 0 18" />
        </svg>
      )
    case 'search':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="6" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      )
    case 'spinner':
    case 'loading':
      return <Spinner className={className} />
    case 'plus':
      return (
        <svg {...props}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      )
    case 'close':
    case 'x':
      return (
        <svg {...props}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      )
    case 'download':
      return (
        <svg {...props}>
          <path d="M12 4v10M8 10l4 4 4-4M5 18h14" />
        </svg>
      )
    case 'export':
      return (
        <svg {...props}>
          <path d="M12 3v10M8 7l4-4 4 4M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5" />
        </svg>
      )
    case 'edit':
      return (
        <svg {...props}>
          <path d="M4 20h4l10-10-4-4L4 16v4zM13 7l4 4" />
        </svg>
      )
    case 'save':
      return (
        <svg {...props}>
          <path d="M5 5h11l3 3v11H5V5zM8 5v5h7V5M8 19v-6h8v6" />
        </svg>
      )
    case 'send':
      return (
        <svg {...props}>
          <path d="M4 12l16-7-7 16-2.5-6.5L4 12z" />
        </svg>
      )
    case 'upload':
      return (
        <svg {...props}>
          <path d="M12 16V6M8 10l4-4 4 4M5 18h14" />
        </svg>
      )
    case 'filter':
      return (
        <svg {...props}>
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
      )
    case 'clock':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      )
    case 'terminal':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M7 10l3 2-3 2M12 14h5" />
        </svg>
      )
    case 'subject':
      return (
        <svg {...props}>
          <path d="M5 7h14M5 12h14M5 17h8" />
        </svg>
      )
    case 'source':
      return (
        <svg {...props}>
          <path d="M12 3v12M8 7l4-4 4 4M5 14v4a2 2 0 002 2h10a2 2 0 002-2v-4" />
        </svg>
      )
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
      )
  }
}

export function Field({ label: text, icon, children, className = '' }) {
  return (
    <label className={`text-sm block ${className}`}>
      <span className="text-slate-600 inline-flex items-center gap-1.5">
        {icon ? <FieldIcon name={icon} className="w-3.5 h-3.5 text-slate-400 shrink-0" /> : null}
        {text}
      </span>
      {icon ? (
        <div className="relative mt-1 [&_input]:mt-0 [&_select]:mt-0 [&_textarea]:mt-0 [&_input]:pl-9 [&_select]:pl-9 [&_textarea]:pl-9">
          <span className="pointer-events-none absolute left-0 top-0 z-10 flex h-10 w-9 items-center justify-center text-slate-400">
            <FieldIcon name={icon} />
          </span>
          {children}
        </div>
      ) : (
        children
      )}
    </label>
  )
}

export function PasswordInput({ className = inputCls, ...rest }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input type={visible ? 'text' : 'password'} className={`${className} pr-10`} {...rest} />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        <FieldIcon name={visible ? 'eyeOff' : 'eye'} className="w-4 h-4" />
      </button>
    </div>
  )
}

export function Btn({
  icon,
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  iconClassName = 'w-4 h-4 shrink-0',
  loading = false,
  disabled,
  ...rest
}) {
  const variants = {
    primary: btnPrimary,
    secondary: btnSecondary,
    small: btnSmall,
    dark: btnDark,
    danger: btnDanger,
  }
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${variants[variant] || btnPrimary} ${className}`}
      {...rest}
    >
      {loading ? <Spinner className={iconClassName} /> : icon ? <FieldIcon name={icon} className={iconClassName} /> : null}
      {children}
    </button>
  )
}

export function matchesName(query, ...values) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return true
  return values.some((v) => String(v || '').toLowerCase().includes(q))
}

export function SearchInput({ value, onChange, placeholder, className = '', inputClassName = '', ...rest }) {
  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-9 items-center justify-center text-slate-400">
        <FieldIcon name="search" className="w-4 h-4" />
      </span>
      <input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 ${inputClassName}`}
        {...rest}
      />
    </div>
  )
}

export function Alert({ error, success }) {
  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (success) return <p className="text-sm text-emerald-700">{success}</p>
  return null
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  className = '',
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  const widths = {
    sm: 'sm:max-w-md',
    md: 'sm:max-w-xl',
    lg: 'sm:max-w-3xl',
    xl: 'sm:max-w-5xl',
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={`relative z-10 w-full ${widths[size] || widths.md} max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden ${className}`}
      >
        <div className="shrink-0 flex items-start gap-3 border-b border-slate-200 px-4 sm:px-5 py-3.5">
          <div className="min-w-0 flex-1">
            {title ? (
              <h3 id={titleId} className="text-lg font-semibold text-slate-900 truncate">
                {title}
              </h3>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            <FieldIcon name="close" className="w-4 h-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-5 py-4">{children}</div>
        {footer ? (
          <div className="shrink-0 border-t border-slate-200 bg-slate-50 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-end gap-2">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  )
}

export function Table({ columns, children, empty, isEmpty, loading = false }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-500 border-b">
          <tr>
            {columns.map((c) => (
              <th key={c} className="px-4 py-3 font-medium whitespace-nowrap">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10">
                <div className="flex justify-center">
                  <Loading label="Loading…" />
                </div>
              </td>
            </tr>
          ) : (
            <>
              {children}
              {isEmpty && (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-6 text-slate-500 text-center">
                    {empty || 'Nothing to show.'}
                  </td>
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>
    </div>
  )
}

export const Tr = ({ children, className = '' }) => (
  <tr className={`border-b border-slate-100 hover:bg-slate-50 align-top ${className}`}>{children}</tr>
)
export const Td = ({ children, className = '' }) => (
  <td className={`px-4 py-3 text-slate-700 ${className}`}>{children}</td>
)

export function Stat({ label: text, value, tone = 'slate' }) {
  const bg = {
    slate: 'bg-white border-slate-200',
    amber: 'bg-amber-50 border-amber-200',
    sky: 'bg-sky-50 border-sky-200',
    green: 'bg-emerald-50 border-emerald-200',
    red: 'bg-red-50 border-red-200',
  }
  return (
    <div className={`rounded-lg border p-4 ${bg[tone]}`}>
      <p className="text-xs uppercase tracking-wide text-slate-500">{text}</p>
      <p className="text-2xl font-semibold text-slate-900 mt-1">{value}</p>
    </div>
  )
}

export function errorMessage(err) {
  const outstanding = err.payload?.details?.outstanding
  if (outstanding?.length) return `${err.message}: ${outstanding.join(', ')}`
  const fields = err.payload?.errors
  if (fields?.length) return `${err.message}: ${fields.map((f) => `${f.path} ${f.message}`).join('; ')}`
  return err.message
}

// Run an async action with shared busy/error state.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  async function run(fn, successMessage = '') {
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const result = await fn()
      if (successMessage) setSuccess(successMessage)
      return result
    } catch (err) {
      setError(errorMessage(err))
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, success, run, setError, setSuccess }
}
