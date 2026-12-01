import axios from 'axios'

const DEFAULT_API_URL = 'http://localhost:5400/api'

export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '')

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('geomeet_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const hasSession = Boolean(localStorage.getItem('geomeet_token'))
    const isAuthRoute = url.includes('/login') || url.includes('/register')

    if (status === 401 && hasSession && !isAuthRoute) {
      window.dispatchEvent(new Event('geomeet:unauthorized'))
    }

    if (!error.response) {
      error.friendlyMessage =
        'Impossible de joindre le serveur GeoMeet. Verifiez que l API est lancee.'
    } else {
      error.friendlyMessage = error.response.data?.message || 'Une erreur est survenue.'
    }

    return Promise.reject(error)
  },
)

export default api
