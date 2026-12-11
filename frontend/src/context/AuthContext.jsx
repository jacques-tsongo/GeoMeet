import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { authService } from '../services/authService'
import { disconnectSocket } from '../services/socket'
import { AuthContext } from './authContext'

const TOKEN_KEY = 'geomeet_token'
const USER_KEY = 'geomeet_user'

const PRIVATE_PREFIXES = ['/dashboard', '/meeting']

function isPrivatePath(pathname = window.location.pathname) {
  return PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

function clearStoredSession() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    sessionStorage.clear()
  } catch {
    // localStorage indisponible (mode privé strict) : on continue.
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(readStoredUser)
  const [initializing, setInitializing] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY)),
  )
  const validatingRef = useRef(false)

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
    setToken(nextToken)
    setUser(nextUser)
    setInitializing(false)
  }, [])

  const clearSession = useCallback(() => {
    clearStoredSession()
    setToken(null)
    setUser(null)
    setInitializing(false)
    disconnectSocket()
  }, [])

  // Validation de la session au montage et à chaque changement de token.
  useEffect(() => {
    let cancelled = false

    if (!token) {
      return () => {
        cancelled = true
      }
    }

    queueMicrotask(() => {
      if (!cancelled) setInitializing(true)
    })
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

  // Réaction aux 401 (token expiré / révoqué) émis par axios.
  useEffect(() => {
    const handleUnauthorized = () => clearSession()
    window.addEventListener('geomeet:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('geomeet:unauthorized', handleUnauthorized)
  }, [clearSession])

  // Gestion du retour via les flèches du navigateur et du cache BFCache.
  // Le point clé : on ne considère jamais qu'une page déjà chargée prouve
  // que l'utilisateur est connecté. On revalide systématiquement le token.
  useEffect(() => {
    const revalidate = () => {
      if (validatingRef.current) return
      const stored = localStorage.getItem(TOKEN_KEY)

      if (!stored) {
        setToken(null)
        setUser(null)
        setInitializing(false)
        if (isPrivatePath()) {
          // Remplacement complet : aucune donnée privée restaurée ne subsiste.
          window.location.replace('/login')
        }
        return
      }

      validatingRef.current = true
      setInitializing(true)
      authService
        .me()
        .then((profile) => {
          setUser(profile)
          localStorage.setItem(USER_KEY, JSON.stringify(profile))
        })
        .catch(() => {
          clearSession()
          if (isPrivatePath()) window.location.replace('/login')
        })
        .finally(() => {
          validatingRef.current = false
          setInitializing(false)
        })
    }

    const handlePageShow = (event) => {
      // event.persisted === true : page restaurée depuis le cache BFCache.
      if (event.persisted) revalidate()
    }

    const handlePopState = () => {
      // Navigation arrière/avant du navigateur. Si l'on revient sur une page
      // privée, on revalide systématiquement la session auprès du serveur :
      // on ne se fie jamais à l'état React conservé en mémoire.
      if (isPrivatePath()) revalidate()
    }

    // Déconnexion depuis un autre onglet.
    const handleStorage = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) {
        setToken(null)
        setUser(null)
        setInitializing(false)
        disconnectSocket()
        if (isPrivatePath()) window.location.replace('/login')
      }
    }

    window.addEventListener('pageshow', handlePageShow)
    window.addEventListener('popstate', handlePopState)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener('pageshow', handlePageShow)
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('storage', handleStorage)
    }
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
    // On capture le token, on vide immédiatement le client (le plus tôt
    // possible), puis on demande la révocation serveur sans bloquer l'UI.
    const currentToken = localStorage.getItem(TOKEN_KEY)
    clearSession()
    if (currentToken) {
      authService.logout(currentToken).catch(() => {
        // Révocation serveur best-effort (token de toute façon supprimé client).
      })
    }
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
