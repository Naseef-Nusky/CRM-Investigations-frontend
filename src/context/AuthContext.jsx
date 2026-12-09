import { createContext, useContext, useEffect, useState } from 'react'
import {
  api,
  setAccessToken,
  clearSessionStorage,
  restoreSession,
  USER_KEY,
} from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function bootstrap() {
      try {
        const next = await restoreSession()
        setUser(next)
      } catch {
        clearSessionStorage()
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    bootstrap()
  }, [])

  async function login(email, password, totpCode) {
    const res = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(totpCode ? { totpCode } : {}),
      }),
    })
    setAccessToken(res.data.accessToken)
    setUser(res.data.user)
    localStorage.setItem(USER_KEY, JSON.stringify(res.data.user))
    return res.data.user
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // ignore
    }
    clearSessionStorage()
    setUser(null)
  }

  async function refreshUser() {
    const res = await api('/auth/me')
    setUser(res.data.user)
    localStorage.setItem(USER_KEY, JSON.stringify(res.data.user))
    return res.data.user
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
