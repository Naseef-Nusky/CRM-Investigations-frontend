import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, setAccessToken, USER_KEY } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui'

const DOMAIN_SUFFIX = import.meta.env.VITE_APP_DOMAIN_SUFFIX || 'trial.investigatorscrm.com'

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

const LANGUAGES = [
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-AU', label: 'English (Australia)' },
]

export default function Signup() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    companyName: '',
    phone: '',
    language: 'en-GB',
    slug: '',
    password: '',
    agreePrivacy: false,
  })
  const [slugTouched, setSlugTouched] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user && ['SUPER_ADMIN', 'MANAGEMENT', 'OFFICE_ADMIN', 'ACCOUNTS'].includes(user.role)) {
    return <Navigate to="/" replace />
  }

  useEffect(() => {
    if (!slugTouched) {
      setForm((f) => ({ ...f, slug: slugify(f.companyName) }))
    }
  }, [form.companyName, slugTouched])

  const subdomainPreview = useMemo(() => {
    const s = form.slug || 'your-company'
    return `${s}.${DOMAIN_SUFFIX}`
  }, [form.slug])

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.agreePrivacy) {
      setError('Please agree to the Privacy Policy to continue.')
      return
    }
    if (!form.slug || form.slug.length < 2) {
      setError('Choose a subdomain for your company.')
      return
    }
    setSubmitting(true)
    try {
      const res = await api('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          companyName: form.companyName.trim(),
          phone: form.phone.trim() || null,
          language: form.language,
          slug: form.slug,
          password: form.password,
          agreePrivacy: true,
        }),
      })
      setAccessToken(res.data.accessToken)
      localStorage.setItem(USER_KEY, JSON.stringify(res.data.user))
      navigate('/')
      window.location.reload()
    } catch (err) {
      setError(err.message || 'Signup failed')
    } finally {
      setSubmitting(false)
    }
  }

  const field =
    'w-full rounded border-0 bg-[#eef3f7] px-3 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7fd4ea]'
  const label = 'sr-only'

  return (
    <div className="min-h-screen bg-[#e8f4f8] text-slate-800">
      <div className="mx-auto max-w-6xl px-4 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        {/* Left marketing panel */}
        <div className="order-2 lg:order-1 max-w-xl">
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-slate-800 leading-tight">
            Welcome to{' '}
            <span className="text-[#6ec8e0]">Investigators CRM</span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-md">
            Start your 1-month free trial with all features and integrations enabled,
            out-of-the-box.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-slate-600">
            <li>Client, call and case management for investigation firms</li>
            <li>Investigator portal with evidence and report workflow</li>
            <li>Your company data stays private and isolated</li>
          </ul>
          <p className="mt-10 text-sm text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="text-[#2a9bb8] font-medium underline">
              Sign in
            </Link>
          </p>
        </div>

        {/* Right form card */}
        <div className="order-1 lg:order-2">
          <div className="mx-auto w-full max-w-md rounded-2xl bg-white shadow-[0_8px_40px_rgba(30,80,100,0.12)] px-6 sm:px-8 py-8">
            <div className="flex justify-center mb-6">
              <div className="flex items-center gap-2">
                <span className="h-9 w-9 rounded-full bg-[#6ec8e0] text-slate-900 text-sm font-bold flex items-center justify-center">
                  IC
                </span>
                <span className="text-lg font-semibold tracking-wide text-slate-700">
                  Investigators CRM
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className={label} htmlFor="email">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  className={field}
                  placeholder="Email Address"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={label} htmlFor="firstName">
                    First Name
                  </label>
                  <input
                    id="firstName"
                    required
                    className={field}
                    placeholder="First Name"
                    value={form.firstName}
                    onChange={(e) => setField('firstName', e.target.value)}
                  />
                </div>
                <div>
                  <label className={label} htmlFor="lastName">
                    Last Name
                  </label>
                  <input
                    id="lastName"
                    required
                    className={field}
                    placeholder="Last Name"
                    value={form.lastName}
                    onChange={(e) => setField('lastName', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className={label} htmlFor="companyName">
                  Company Name
                </label>
                <input
                  id="companyName"
                  required
                  className={field}
                  placeholder="Company Name"
                  value={form.companyName}
                  onChange={(e) => setField('companyName', e.target.value)}
                />
              </div>

              <div>
                <label className={label} htmlFor="phone">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  className={field}
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                />
              </div>

              <div>
                <label className={label} htmlFor="language">
                  Language
                </label>
                <select
                  id="language"
                  required
                  className={`${field} appearance-none`}
                  value={form.language}
                  onChange={(e) => setField('language', e.target.value)}
                >
                  <option value="" disabled>
                    -- Select Language --
                  </option>
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5 px-0.5">Your Domain</p>
                <div className="flex rounded overflow-hidden bg-[#eef3f7] focus-within:ring-2 focus-within:ring-[#7fd4ea]">
                  <input
                    required
                    className="min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-sm focus:outline-none"
                    placeholder="your-company"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true)
                      setField('slug', slugify(e.target.value))
                    }}
                  />
                  <span className="shrink-0 flex items-center px-3 text-sm text-slate-500 bg-[#e4ebf1]">
                    .{DOMAIN_SUFFIX}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 px-0.5">
                  Your workspace: <span className="font-medium text-slate-700">{subdomainPreview}</span>
                </p>
              </div>

              <div>
                <label className={label} htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={12}
                  autoComplete="new-password"
                  className={field}
                  placeholder="Password (min 12 characters)"
                  value={form.password}
                  onChange={(e) => setField('password', e.target.value)}
                />
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                Your data will be located in <strong>UK</strong>. Contact sales to request your data
                to be hosted elsewhere.
              </p>

              <label className="flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={form.agreePrivacy}
                  onChange={(e) => setField('agreePrivacy', e.target.checked)}
                />
                <span>
                  By starting a trial, I agree to Investigators CRM&apos;s{' '}
                  <a href="#privacy" className="text-[#2a9bb8] underline">
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                aria-busy={submitting || undefined}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#8fd6ea] hover:bg-[#6ec8e0] text-slate-900 font-bold tracking-wide uppercase py-3.5 text-sm disabled:opacity-60 mt-1"
              >
                {submitting ? <Spinner className="w-4 h-4" /> : null}
                {submitting ? 'Starting trial…' : 'Start Trial'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
