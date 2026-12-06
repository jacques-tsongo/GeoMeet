export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function displayName(user) {
  if (!user) return ''
  return `${user.prenom || ''} ${user.nom || ''}`.trim()
}

export function getInitials(user) {
  if (!user) return '?'
  const first = (user.prenom || '').trim().charAt(0)
  const last = (user.nom || '').trim().charAt(0)
  const initials = `${first}${last}`.toUpperCase()
  return initials || (user.email || '?').charAt(0).toUpperCase()
}

export function formatDistance(meters) {
  if (meters == null || !Number.isFinite(meters)) return 'En attente...'
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`
}

export function haversineMeters(a, b) {
  const earthRadius = 6371000
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180
  const lat1 = (a.latitude * Math.PI) / 180
  const lat2 = (b.latitude * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 2 * earthRadius * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function escapeAttr(value) {
  return escapeHtml(value)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
