import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { connectSocket, disconnectSocket } from '../services/socket'
import { SocketContext } from './socketContext'

export function SocketProvider({ children }) {
  const { token } = useAuth()
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    if (!token) {
      disconnectSocket()
      return undefined
    }

    const instance = connectSocket(token)
    if (!instance) {
      queueMicrotask(() => setSocket(null))
      return undefined
    }
    queueMicrotask(() => setSocket(instance))

    return undefined
  }, [token])

  const effectiveSocket = useMemo(() => (token ? socket : null), [token, socket])

  const value = useMemo(() => ({ socket: effectiveSocket }), [effectiveSocket])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}
