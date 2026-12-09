import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { clientPath } from '../lib/refs'
import { useAuth } from '../context/AuthContext'
import { Badge, CASE_STATUSES, EmailLink, label, money, PhoneLink } from '../components/ui'

function useCountUp(target, enabled, duration = 900) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!enabled) return undefined
    const end = Number(target) || 0
    if (end === 0) {
      setValue(0)
      return undefined
    }
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setValue(end)
      return undefined
    }

    let frame
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - t) ** 3
      setValue(Math.round(end * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, enabled, duration])

  return value
}

function Stat({ label: text, value, tone = 'slate', delay = 0, moneyMode = false, alert = false }) {
  const animated = useCountUp(moneyMode ? 0 : value, !moneyMode, 850 + delay * 40)
  const tones = {
    slate: 'from-white to-[#f7f9fc] border-[var(--crm-border)]',
    amber: 'from-amber-50 to-white border-amber-200/80',
    sky: 'from-[#e8f7fb] to-white border-[#b7e4ef]',
    green: 'from-emerald-50 to-white border-emerald-200/80',
    red: 'from-rose-50 to-white border-rose-200/80',
  }

  return (
    <div
      className={`dash-enter dash-card relative overflow-hidden rounded-xl border bg-gradient-to-br p-4 ${tones[tone]} ${
        alert ? 'dash-pulse' : ''
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[var(--crm-accent)]/10" />
      <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--crm-muted)]">{text}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--crm-text)] tabular-nums">
        {moneyMode ? value : animated}
      </p>
    </div>
  )
}

function Section({ title, to, linkLabel = 'View all', children, delay = 0 }) {
  return (
    <section
      className="dash-enter rounded-xl border border-[var(--crm-border)] bg-white p-5 shadow-[0_1px_0_rgba(26,35,50,0.03)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-semibold text-[var(--crm-text)]">{title}</h3>
        {to && (
          <Link
            to={to}
            className="text-sm text-[var(--crm-accent-strong)] transition-colors hover:text-[var(--crm-accent)] hover:underline"
          >
            {linkLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="dash-shimmer h-24 rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="dash-shimmer h-24 rounded-xl" />
        ))}
      </div>
      <div className="dash-shimmer h-48 rounded-xl" />
    </div>
  )
}

function InvestigatorDashboard({ data, user, ready }) {
  const buckets = [
    ['Newly assigned', data.buckets?.newlyAssigned, 'sky'],
    ['Awaiting instructions', data.buckets?.awaitingInstructions, 'amber'],
    ['Progress due', data.buckets?.outstandingProgress, 'amber'],
    ['Reports to submit', data.buckets?.awaitingReport, 'red'],
  ]

  return (
    <div className="space-y-8">
      <header className="dash-enter rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-rail)] px-5 py-6 text-white sm:px-7">
        <p className="text-[11px] uppercase tracking-[0.18em] text-slate-300">Investigator portal</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Hello, {user?.firstName || 'Investigator'}
        </h2>
        <p className="mt-1 text-sm text-slate-300">Your assigned cases and outstanding work.</p>
        {data.unreadNotifications > 0 && (
          <Link to="/notifications" className="mt-3 inline-block text-sm text-amber-200 hover:underline">
            {data.unreadNotifications} unread notification(s) — view
          </Link>
        )}
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Assigned cases" value={data.stats?.assigned || 0} delay={60} />
        <Stat label="Active" value={data.stats?.active || 0} tone="sky" delay={110} />
        <Stat label="Reports outstanding" value={data.stats?.awaitingReport || 0} tone="amber" delay={160} alert={Boolean(data.stats?.awaitingReport)} />
        <Stat label="Completed" value={data.stats?.completed || 0} tone="green" delay={210} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {buckets.map(([title, list], index) => (
          <Section key={title} title={title} to="/cases" delay={260 + index * 40}>
            <ul className="space-y-2">
              {(list || []).length === 0 && <li className="text-sm text-[var(--crm-muted)]">Nothing here.</li>}
              {(list || []).slice(0, 8).map((inv) => (
                <li key={inv.id} className="rounded-lg border border-[var(--crm-border)] px-3 py-3 text-sm">
                  <Link to={`/cases/${encodeURIComponent(inv.reference)}`} className="font-medium hover:underline">
                    {inv.reference}
                  </Link>
                  <p className="text-[var(--crm-muted)] mt-0.5">
                    {inv.client?.fullName || '—'} · {label(inv.status)} · {inv.service?.name || '—'}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const isInvestigator = user?.role === 'INVESTIGATOR'
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    api(isInvestigator ? '/dashboard/investigator' : '/dashboard')
      .then((res) => {
        setData(res.data)
        requestAnimationFrame(() => setReady(true))
      })
      .catch((err) => setError(err.message))
  }, [isInvestigator])

  const pipelineMax = useMemo(() => {
    if (!data?.caseStatusCounts) return 1
    return Math.max(1, ...CASE_STATUSES.map((s) => data.caseStatusCounts[s] || 0))
  }, [data])

  const workloadMax = useMemo(() => {
    if (!data?.investigatorWorkload?.length) return 1
    return Math.max(1, ...data.investigatorWorkload.map((i) => i.activeCases || 0))
  }, [data])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = user?.firstName || 'there'
  const orgName = user?.organization?.name || 'Investigators CRM'

  if (error) return <p className="text-red-600">{error}</p>
  if (!data) return <DashboardSkeleton />
  if (isInvestigator) return <InvestigatorDashboard data={data} user={user} ready={ready} />

  return (
    <div className="space-y-8">
      <header
        className="dash-enter relative overflow-hidden rounded-2xl border border-[var(--crm-border)] bg-[var(--crm-rail)] px-5 py-6 text-white sm:px-7"
        style={{ animationDelay: '0ms' }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(0,163,196,0.35),_transparent_55%)]" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-[var(--crm-accent)]/20 blur-2xl" />
        <div className="relative">
          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-300">{orgName}</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting}, {firstName}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-slate-300">
            Here is what needs attention across cases, calls, and finance today.
          </p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {[
              ['/calls', 'New call', true],
              ['/cases', 'Open cases', false],
              ['/clients', 'Clients', false],
              [
                '/notifications',
                data.unreadNotifications ? `Notifications (${data.unreadNotifications})` : 'Notifications',
                false,
              ],
            ].map(([to, text, primary]) => (
              <Link
                key={to}
                to={to}
                className={`inline-flex h-9 min-w-[7.5rem] items-center justify-center rounded-full px-4 text-sm font-medium transition active:scale-[0.98] ${
                  primary
                    ? 'bg-[var(--crm-accent)] text-[var(--crm-rail)] hover:bg-[#19b4d2]'
                    : 'border border-white/20 bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                {text}
              </Link>
            ))}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="New clients (7 days)" value={data.stats.newClients} delay={60} />
        <Stat label="New enquiries (7 days)" value={data.stats.newEnquiries ?? data.stats.openEnquiries} tone="sky" delay={90} />
        <Stat label="Open enquiries" value={data.stats.openEnquiries} tone="sky" delay={110} />
        <Stat label="Calls today" value={data.stats.callsToday} delay={160} />
        <Stat label="Incoming calls" value={data.stats.callsInToday ?? 0} delay={180} />
        <Stat label="Outgoing calls" value={data.stats.callsOutToday ?? 0} delay={190} />
        <Stat
          label="Outstanding callbacks"
          value={data.stats.outstandingCallbacks}
          tone="amber"
          delay={210}
          alert={Boolean(data.stats.outstandingCallbacks)}
        />
        <Stat
          label="Overdue reports"
          value={data.stats.overdueReports ?? 0}
          tone="red"
          delay={230}
          alert={Boolean(data.stats.overdueReports)}
        />
      </div>

      {(data.payments || data.quotations || data.stats.dueReminders !== undefined) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.payments && (
            <>
              <Stat label="Revenue today" value={money(data.payments.revenueToday)} tone="green" delay={260} moneyMode />
              <Stat label="Revenue this month" value={money(data.payments.revenueMonth)} delay={300} moneyMode />
              <Stat
                label={`Outstanding invoices (${data.payments.outstandingInvoices?.count ?? 0})`}
                value={money(data.payments.outstandingInvoices?.total ?? 0)}
                tone="amber"
                delay={340}
                moneyMode
              />
              <Stat label="Pending payments" value={data.payments.pendingPayments} tone="amber" delay={380} />
              <Stat label="Part payments" value={data.payments.partPayments ?? 0} tone="amber" delay={390} />
              <Stat label="Refunds" value={data.payments.refunds ?? 0} tone="red" delay={400} />
              <Stat label="Invoices issued" value={data.payments.invoicesIssued ?? 0} delay={410} />
              <Stat label="Revenue this week" value={money(data.payments.revenueWeek)} delay={415} moneyMode />
            </>
          )}
          {data.quotations && (
            <>
              <Stat label="Quotes issued" value={data.quotations.ISSUED} tone="sky" delay={420} />
              <Stat label="Quotes accepted" value={data.quotations.ACCEPTED} tone="green" delay={460} />
              <Stat label="Quotes declined" value={data.quotations.DECLINED} delay={500} />
            </>
          )}
          {data.serviceDecisions && (
            <>
              <Stat label="Services accepted" value={data.serviceDecisions.ACCEPTED || 0} tone="green" delay={510} />
              <Stat label="Services declined" value={data.serviceDecisions.DECLINED || 0} delay={520} />
            </>
          )}
          {data.stats.dueReminders !== undefined && (
            <Stat
              label="Reminders due"
              value={data.stats.dueReminders}
              tone={data.stats.dueReminders ? 'red' : 'slate'}
              delay={540}
              alert={Boolean(data.stats.dueReminders)}
            />
          )}
          {data.stats.readyForAllocation !== undefined && (
            <Stat label="Ready for allocation" value={data.stats.readyForAllocation} tone="sky" delay={580} />
          )}
          {data.stats.awaitingManagementReview !== undefined && (
            <Stat label="Awaiting review" value={data.stats.awaitingManagementReview} tone="amber" delay={620} />
          )}
        </div>
      )}

      {data.caseStatusCounts && (
        <Section title="Case pipeline" to="/cases" linkLabel="View cases" delay={280}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {CASE_STATUSES.map((status, index) => {
              const count = data.caseStatusCounts[status] || 0
              const width = `${Math.max(count ? 8 : 0, (count / pipelineMax) * 100)}%`
              return (
                <Link
                  key={status}
                  to={`/cases?status=${status}`}
                  className="dash-card group rounded-lg border border-[var(--crm-border)] bg-[var(--crm-bg)]/60 p-3 hover:bg-white"
                  style={{ animationDelay: `${320 + index * 35}ms` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge status={status} />
                    <span className="text-lg font-semibold tabular-nums text-[var(--crm-text)]">{count}</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`dash-bar h-full rounded-full bg-[var(--crm-accent)] ${ready ? '' : 'opacity-0'}`}
                      style={{ width, animationDelay: `${420 + index * 40}ms` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-[var(--crm-muted)] transition-colors group-hover:text-[var(--crm-accent-strong)]">
                    {label(status)}
                  </p>
                </Link>
              )
            })}
          </div>
        </Section>
      )}

      {data.investigatorWorkload?.length > 0 && (
        <Section title="Investigator workload" to="/investigators" delay={360}>
          <ul className="space-y-3">
            {data.investigatorWorkload.map((i, index) => {
              const width = `${Math.max(i.activeCases ? 10 : 0, (i.activeCases / workloadMax) * 100)}%`
              return (
                <li
                  key={i.id}
                  className="dash-enter rounded-lg border border-transparent px-1 py-1.5 hover:border-[var(--crm-border)] hover:bg-[var(--crm-bg)]/50"
                  style={{ animationDelay: `${400 + index * 50}ms` }}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-[var(--crm-text)]">
                      {i.name}
                      {i.availability && <span className="font-normal text-[var(--crm-muted)]"> · {i.availability}</span>}
                    </span>
                    <span className="tabular-nums text-[var(--crm-muted)]">{i.activeCases} active</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`dash-bar h-full rounded-full bg-[var(--crm-rail)] ${ready ? '' : 'opacity-0'}`}
                      style={{ width, animationDelay: `${480 + index * 55}ms` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Outstanding callbacks" to="/calls?callbacks=true" delay={420}>
          <ul className="space-y-2">
            {data.callbacks.length === 0 && (
              <li className="rounded-lg bg-[var(--crm-bg)] px-3 py-4 text-sm text-[var(--crm-muted)]">
                No outstanding callbacks.
              </li>
            )}
            {data.callbacks.map((call, index) => (
              <li
                key={call.id}
                className="dash-enter rounded-lg border border-[var(--crm-border)] bg-[var(--crm-bg)]/40 px-3 py-3 text-sm transition hover:border-[var(--crm-accent)]/40 hover:bg-white"
                style={{ animationDelay: `${460 + index * 45}ms` }}
              >
                <p className="font-medium text-[var(--crm-text)]">
                  {call.client?.fullName || call.personSpokenTo || 'Unknown'}
                </p>
                <p className="mt-0.5 text-[var(--crm-muted)]">
                  <PhoneLink value={call.telephone} /> · Due {new Date(call.followUpAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Recent calls" to="/calls" delay={460}>
          <ul className="space-y-2">
            {data.recentCalls.map((call, index) => (
              <li
                key={call.id}
                className="dash-enter rounded-lg border border-[var(--crm-border)] bg-[var(--crm-bg)]/40 px-3 py-3 text-sm transition hover:border-[var(--crm-accent)]/40 hover:bg-white"
                style={{ animationDelay: `${500 + index * 45}ms` }}
              >
                <p className="font-medium text-[var(--crm-text)]">
                  {call.direction} · {call.outcome.replaceAll('_', ' ')}
                </p>
                <p className="mt-0.5 text-[var(--crm-muted)]">
                  {call.client?.fullName || call.personSpokenTo || 'No client'} ·{' '}
                  {new Date(call.contactedAt).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Recent clients" to="/clients" delay={520}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--crm-border)] text-[var(--crm-muted)]">
              <tr>
                <th className="py-2 font-medium">Client</th>
                <th className="py-2 font-medium">Phone</th>
                <th className="py-2 font-medium">Email</th>
                <th className="py-2 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {data.recentClients.map((c, index) => (
                <tr
                  key={c.id}
                  className="dash-enter border-b border-slate-100 transition hover:bg-[var(--crm-bg)]/70"
                  style={{ animationDelay: `${560 + index * 40}ms` }}
                >
                  <td className="py-2.5">
                    <Link to={clientPath(c)} className="font-medium text-[var(--crm-text)] hover:text-[var(--crm-accent-strong)] hover:underline">
                      {c.reference ? <span className="mr-2 text-xs text-[var(--crm-muted)]">{c.reference}</span> : null}
                      {c.fullName}
                    </Link>
                  </td>
                  <td className="py-2.5 text-[var(--crm-muted)]">
                    <PhoneLink value={c.telephone} />
                  </td>
                  <td className="py-2.5 text-[var(--crm-muted)]">
                    <EmailLink value={c.email} />
                  </td>
                  <td className="py-2.5 text-[var(--crm-muted)]">{c.enquirySource || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  )
}
