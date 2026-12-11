import axios from 'axios'

const isDev = import.meta.env.DEV

// En développement uniquement, on tolère une URL par défaut.
// En production, on n'utilise JAMAIS localhost : si VITE_API_URL manque, on
// laisse l'URL vide (requêtes relatives, qui échoueront clairement) plutôt que
// de contacter silencieusement la machine de développement.
const DEV_FALLBACK_API_URL = 'http://localhost:5900/api'
const RAW_API_URL = import.meta.env.VITE_API_URL || (isDev ? DEV_FALLBACK_API_URL : '')

export const API_URL = String(RAW_API_URL).replace(/\/+$/, '')

if (!import.meta.env.VITE_API_URL) {
  const message =
    '[GeoMeet] VITE_API_URL est absent. En production (Vercel), définissez VITE_API_URL vers le backend Render (ex: https://xxx.onrender.com/api).'
  if (isDev) console.warn(message)
  else console.error(message)
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('geomeet_token')
  if (token && !config.headers.Authorization) {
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
        'Impossible de joindre le serveur GeoMeet. Vérifiez la configuration de l’API.'
    } else {
      error.friendlyMessage = error.response.data?.message || 'Une erreur est survenue.'
    }

    return Promise.reject(error)
  },
)

export default api
