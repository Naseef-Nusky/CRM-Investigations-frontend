/** Human client ID: CLT-2026-0001 */
export function isClientRef(value) {
  return /^CLT-\d{4}-\d+$/i.test(String(value || '').trim())
}

/** Human case ID: INV-2026-0001 */
export function isCaseRef(value) {
  return /^INV-\d{4}-\d+$/i.test(String(value || '').trim())
}

/** Prisma cuid / similar opaque ids — never show these in the UI. */
export function isOpaqueId(value) {
  const s = String(value || '').trim()
  if (!s || isClientRef(s) || isCaseRef(s)) return false
  return /^c[a-z0-9]{20,}$/i.test(s) || (/^[a-z0-9]{20,}$/i.test(s) && !s.includes('-'))
}

export function clientPath(client) {
  const key = client?.reference || client?.id
  if (!key) return '/clients'
  return `/clients/${encodeURIComponent(key)}`
}

export function casePath(investigation) {
  const key = investigation?.reference || investigation?.id
  if (!key) return '/cases'
  return `/cases/${encodeURIComponent(key)}`
}

export function displayClientId(client) {
  return client?.reference || null
}

export function displayCaseId(investigation) {
  return investigation?.reference || null
}
