import { useContext } from 'react'
import { SocketContext } from '../context/socketContext'

export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket doit être utilisé dans un SocketProvider.')
  }
  return context
}
