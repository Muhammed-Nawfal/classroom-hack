import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext'

const STORAGE_KEY = 'classroom-app:auth'

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { isAuthenticated: false, user: null }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return { isAuthenticated: false, user: null }
    if (parsed.isAuthenticated !== true) return { isAuthenticated: false, user: null }
    return {
      isAuthenticated: true,
      user: parsed.user ?? { name: 'Guest' },
    }
  } catch {
    return { isAuthenticated: false, user: null }
  }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => readStoredAuth())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore storage failures (private mode, etc.)
    }
  }, [state])

  const login = useCallback((user) => {
    setState({ isAuthenticated: true, user: user ?? { name: 'Guest' } })
  }, [])

  const logout = useCallback(() => {
    setState({ isAuthenticated: false, user: null })
  }, [])

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
