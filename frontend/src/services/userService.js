import api from './api'

export const userService = {
  async search(query) {
    const { data } = await api.get('/users/search', { params: { q: query } })
    return data
  },
}
