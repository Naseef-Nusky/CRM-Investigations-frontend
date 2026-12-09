const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api'
const TOKEN_KEY = 'crm_accessToken'
const USER_KEY = 'crm_user'

let accessToken = localStorage.getItem(TOKEN_KEY) || localStorage.getItem('accessToken') || null
let refreshPromise = null

// Migrate legacy keys once.
if (accessToken && !localStorage.getItem(TOKEN_KEY)) {
  localStorage.setItem(TOKEN_KEY, accessToken)
  localStorage.removeItem('accessToken')
}
if (localStorage.getItem('user') && !localStorage.getItem(USER_KEY)) {
  localStorage.setItem(USER_KEY, localStorage.getItem('user'))
  localStorage.removeItem('user')
}

export function setAccessToken(token) {
  accessToken = token
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export function getAccessToken() {
  return accessToken
}

export function clearSessionStorage() {
  setAccessToken(null)
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem('accessToken')
  localStorage.removeItem('user')
}

function isAuthPath(path) {
  return (
    path.startsWith('/auth/login') ||
    path.startsWith('/auth/signup') ||
    path.startsWith('/auth/refresh') ||
    path.startsWith('/auth/logout')
  )
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const res = await fetch(`${API_URL}/auth/refresh?scope=crm`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope: 'crm' }),
    })
    if (!res.ok) {
      clearSessionStorage()
      throw new Error('Session expired')
    }
    const data = await res.json()
    setAccessToken(data.data.accessToken)
    if (data.data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.data.user))
    return data.data.accessToken
  })()

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

/** Restore session from refresh cookie when access token is missing/expired. */
export async function restoreSession() {
  if (accessToken) {
    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      if (res.ok) {
        const data = await res.json()
        localStorage.setItem(USER_KEY, JSON.stringify(data.data.user))
        return data.data.user
      }
    } catch {
      // try refresh below
    }
  }
  await refreshAccessToken()
  const res = await fetch(`${API_URL}/auth/me`, {
    credentials: 'include',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) {
    clearSessionStorage()
    throw new Error('Session expired')
  }
  const data = await res.json()
  localStorage.setItem(USER_KEY, JSON.stringify(data.data.user))
  return data.data.user
}

export async function api(path, options = {}) {
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  })

  if (res.status === 401 && !options._retry && !isAuthPath(path)) {
    try {
      await refreshAccessToken()
      return api(path, { ...options, _retry: true })
    } catch {
      // fall through with original 401
    }
  }

  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new Error(payload.message || 'Request failed')
    error.status = res.status
    error.payload = payload
    throw error
  }
  return payload
}

async function authFetch(path, init = {}, retried = false) {
  const headers = { ...(init.headers || {}) }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const res = await fetch(`${API_URL}${path}`, { ...init, headers, credentials: 'include' })
  if (res.status === 401 && !retried && !isAuthPath(path)) {
    try {
      await refreshAccessToken()
      return authFetch(path, init, true)
    } catch {
      // fall through
    }
  }
  return res
}

async function throwFromResponse(res) {
  const payload = await res.json().catch(() => ({}))
  const error = new Error(payload.message || 'Request failed')
  error.status = res.status
  error.payload = payload
  throw error
}

export async function apiUpload(path, formData) {
  const res = await authFetch(path, { method: 'POST', body: formData })
  if (!res.ok) await throwFromResponse(res)
  return res.json().catch(() => ({}))
}

function filenameFromResponse(res, fallbackName) {
  let filename = fallbackName
  const disposition = res.headers.get('Content-Disposition') || ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
  if (match) filename = decodeURIComponent(match[1])
  return filename
}

export async function apiDownload(path, fallbackName = 'download') {
  const res = await authFetch(path)
  if (!res.ok) await throwFromResponse(res)
  const blob = await res.blob()
  const filename = filenameFromResponse(res, fallbackName)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function apiViewBlob(path, fallbackName = 'file') {
  const sep = path.includes('?') ? '&' : '?'
  const res = await authFetch(`${path}${sep}inline=1`)
  if (!res.ok) await throwFromResponse(res)
  const blob = await res.blob()
  const filename = filenameFromResponse(res, fallbackName)
  const contentType = res.headers.get('Content-Type') || blob.type || 'application/octet-stream'
  const objectUrl = URL.createObjectURL(blob)
  return { objectUrl, blob, filename, contentType }
}

export function fileUrl(path) {
  return `${API_URL}${path}`
}

export { USER_KEY }
