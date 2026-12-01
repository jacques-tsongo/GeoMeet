import api from './api'

export const meetingService = {
  async getDashboard() {
    const { data } = await api.get('/meetings/dashboard')
    return data
  },

  async sendRequest(receiverId) {
    const { data } = await api.post('/meetings/request', { receiver_id: receiverId })
    return data
  },

  async respondToRequest(requestId, status) {
    const { data } = await api.patch(`/meetings/request/${requestId}`, { status })
    return data
  },

  async getSession(sessionId) {
    const { data } = await api.get(`/meetings/session/${sessionId}`)
    return data
  },

  async endSession(sessionId) {
    const { data } = await api.patch(`/meetings/session/${sessionId}/end`)
    return data
  },
}
