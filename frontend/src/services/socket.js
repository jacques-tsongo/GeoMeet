import { io } from 'socket.io-client'
import { API_URL } from './api'

const isDev = import.meta.env.DEV
const DEV_FALLBACK_SOCKET_URL = 'http://localhost:5900'

// Déduction : VITE_SOCKET_URL > dérivé de VITE_API_URL (on retire /api) >
// repli localhost uniquement en développement. Jamais localhost en production.
const derivedFromApi = API_URL ? API_URL.replace(/\/api$/, '') : ''
export const SOCKET_URL = String(
  import.meta.env.VITE_SOCKET_URL || derivedFromApi || (isDev ? DEV_FALLBACK_SOCKET_URL : ''),
).replace(/\/+$/, '')

let socket = null
let currentToken = null

export function connectSocket(token) {
  if (!token || !SOCKET_URL) {
    if (!SOCKET_URL) {
      console.error(
        '[GeoMeet] URL Socket.IO introuvable. Définissez VITE_SOCKET_URL (ou VITE_API_URL) vers le backend Render.',
      )
    }
    return null
  }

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
