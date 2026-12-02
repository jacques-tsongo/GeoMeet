import { useCallback, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/authService'
import { disconnectSocket } from '../services/socket'
import { AuthContext } from './authContext'

const TOKEN_KEY = 'geomeet_token'
const USER_KEY = 'geomeet_user'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(readStoredUser)
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
    setToken(nextToken)
    setUser(nextUser)
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
    disconnectSocket()
  }, [])

  useEffect(() => {
    let cancelled = false

    if (!token) {
      return () => {
        cancelled = true
      }
    }

    authService
      .me()
      .then((profile) => {
        if (cancelled) return
        setUser(profile)
        localStorage.setItem(USER_KEY, JSON.stringify(profile))
      })
      .catch(() => {
        if (!cancelled) clearSession()
      })
      .finally(() => {
        if (!cancelled) setInitializing(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, clearSession])

  useEffect(() => {
    const handleUnauthorized = () => clearSession()
    window.addEventListener('geomeet:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('geomeet:unauthorized', handleUnauthorized)
  }, [clearSession])

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials)
      persistSession(data.token, data.user)
      return data
    },
    [persistSession],
  )

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload)
      persistSession(data.token, data.user)
      return data
    },
    [persistSession],
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const refreshUser = useCallback(async () => {
    const profile = await authService.me()
    setUser(profile)
    localStorage.setItem(USER_KEY, JSON.stringify(profile))
    return profile
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      initializing,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      refreshUser,
    }),
    [token, user, initializing, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
