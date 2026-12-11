import api from './api'

export const authService = {
  async register(payload) {
    const { data } = await api.post('/register', payload)
    return data
  },

  async login(payload) {
    const { data } = await api.post('/login', payload)
    return data
  },

  async me() {
    const { data } = await api.get('/me')
    return data
  },

  // Révoque le token côté serveur. On transmet explicitement le token car le
  // stockage local est déjà vidé au moment de l'appel (déconnexion immédiate).
  async logout(token) {
    if (!token) return
    await api.post('/logout', null, {
      headers: { Authorization: `Bearer ${token}` },
    })
  },
}
