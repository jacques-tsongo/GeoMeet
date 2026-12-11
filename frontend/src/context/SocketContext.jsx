import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { connectSocket, disconnectSocket } from '../services/socket'
import { SocketContext } from './socketContext'

export function SocketProvider({ children }) {
  const { token } = useAuth()
  const [socket, setSocket] = useState(null)
  const [onlineIds, setOnlineIds] = useState([])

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

    const handleOnline = (ids) => {
      setOnlineIds(Array.isArray(ids) ? ids.map(Number) : [])
    }

    instance.on('users:online', handleOnline)

    return () => {
      instance.off('users:online', handleOnline)
    }
  }, [token])

  const effectiveSocket = useMemo(() => (token ? socket : null), [token, socket])
  const effectiveOnlineIds = useMemo(() => (token ? onlineIds : []), [token, onlineIds])
  const onlineSet = useMemo(() => new Set(effectiveOnlineIds), [effectiveOnlineIds])

  const value = useMemo(
    () => ({
      socket: effectiveSocket,
      onlineIds: effectiveOnlineIds,
      isOnline: (userId) => onlineSet.has(Number(userId)),
    }),
    [effectiveSocket, effectiveOnlineIds, onlineSet],
  )

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}
