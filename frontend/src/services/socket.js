import { io } from 'socket.io-client'
import { API_URL } from './api'

const DEFAULT_SOCKET_URL = 'http://localhost:5400'

export const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api$/, '') || DEFAULT_SOCKET_URL
).replace(/\/+$/, '')

let socket = null
let currentToken = null

export function connectSocket(token) {
  if (!token) return null

  if (socket && currentToken === token) {
    if (!socket.connected) socket.connect()
    return socket
  }

  if (socket) {
    socket.disconnect()
    socket = null
  }

  currentToken = token
  socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
    reconnectionDelay: 600,
    reconnectionDelayMax: 5000,
  })

  return socket
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
  currentToken = null
}
