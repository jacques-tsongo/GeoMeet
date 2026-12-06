import { useCallback, useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { escapeAttr, escapeHtml, getInitials, haversineMeters } from '../lib/utils'

const DEFAULT_MAP_CENTER = [46.6, 2.4]
const DEFAULT_MAP_ZOOM = 6
const MARKER_ANIM_MS = 600
const FIT_PADDING = [80, 80]
const FIT_MAX_ZOOM = 16
const FIT_SINGLE_ZOOM = 15
const IDENTICAL_THRESHOLD_M = 2
const ROUTE_DEBOUNCE_MS = 800

const INITIAL_METRICS = {
  distanceText: 'En attente...',
  durationText: '--',
  instructions: [],
  hasMine: false,
  hasPeer: false,
}

function formatDistance(meters) {
  if (meters == null || !Number.isFinite(meters)) return 'En attente...'
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`
}

function formatStep(step) {
  const distance =
    step.distance < 1000
      ? `${Math.round(step.distance)} metres`
      : `${(step.distance / 1000).toFixed(1)} km`
  const modifier = step.maneuver?.modifier
  const type = step.maneuver?.type
  const direction =
    {
      right: 'a droite',
      left: 'a gauche',
      straight: 'tout droit',
      slight_right: 'legerement a droite',
      slight_left: 'legerement a gauche',
      sharp_right: 'fortement a droite',
      sharp_left: 'fortement a gauche',
    }[modifier] || ''

  if (type === 'arrive') return 'Vous etes arrive.'
  if (type === 'depart') return `Continuez ${distance}`
  if (type === 'turn') return `Tournez ${direction}, puis continuez ${distance}`
  if (type === 'new name') return `Continuez ${distance}`
  return direction ? `Allez ${direction} sur ${distance}` : `Continuez ${distance}`
}

function markerHtml(user, color) {
  const inner = user?.photo
    ? `<img src="${escapeAttr(user.photo)}" alt="">`
    : `<span>${escapeHtml(getInitials(user))}</span>`
  return `<div class="user-marker__bubble" style="--marker-color:${color}"><span class="user-marker__pulse"></span><span class="user-marker__inner">${inner}</span></div>`
}

export function useMeetingMap({ containerRef, currentUser, session }) {
  const [metrics, setMetrics] = useState(INITIAL_METRICS)

  const mapRef = useRef(null)
  const markersRef = useRef({})
  const positionsRef = useRef({})
  const participantUsersRef = useRef({})
  const animationsRef = useRef({})
  const routeLineRef = useRef(null)
  const connectorLineRef = useRef(null)
  const routeTimerRef = useRef(null)
  const initialFitDoneRef = useRef(false)
  const userInteractedRef = useRef(false)
  const currentUserRef = useRef(currentUser)
  const sessionRef = useRef(session)
  const mountedRef = useRef(true)
  const lastSessionIdRef = useRef(null)

  useEffect(() => {
    currentUserRef.current = currentUser
    if (currentUser) participantUsersRef.current[String(currentUser.id)] = currentUser
  }, [currentUser])

  useEffect(() => {
    sessionRef.current = session
    if (session?.peer) participantUsersRef.current[String(session.peer.id)] = session.peer
  }, [session])

  useEffect(
    () => () => {
      mountedRef.current = false
    },
    [],
  )

  const colorForUser = useCallback((userId) => {
    const me = currentUserRef.current
    return me && Number(userId) === Number(me.id) ? '#1971c2' : '#d94848'
  }, [])

  const animateMarkerTo = useCallback((userId, targetLatLng, animate = true) => {
    const marker = markersRef.current[userId]
    if (!marker) return

    if (animationsRef.current[userId]) {
      cancelAnimationFrame(animationsRef.current[userId])
      delete animationsRef.current[userId]
    }

    if (!animate) {
      marker.setLatLng(targetLatLng)
      return
    }

    const from = marker.getLatLng()
    const start = performance.now()

    const step = (now) => {
      const t = Math.min(1, (now - start) / MARKER_ANIM_MS)
      const eased = t * (2 - t)
      const lat = from.lat + (targetLatLng.lat - from.lat) * eased
      const lng = from.lng + (targetLatLng.lng - from.lng) * eased
      marker.setLatLng([lat, lng])
      if (t < 1) {
        animationsRef.current[userId] = requestAnimationFrame(step)
      } else {
        delete animationsRef.current[userId]
      }
    }

    animationsRef.current[userId] = requestAnimationFrame(step)
  }, [])

  const loadRoute = useCallback(async (a, b) => {
    const url = `https://router.project-osrm.org/route/v1/foot/${a.longitude},${a.latitude};${b.longitude},${b.latitude}?overview=full&geometries=geojson&steps=true&language=fr`

    try {
      const response = await fetch(url)
      const data = await response.json()
      const route = data.routes && data.routes[0]
      if (!route || !mountedRef.current || !mapRef.current) return

      const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
      if (routeLineRef.current) routeLineRef.current.remove()
      routeLineRef.current = L.polyline(coords, {
        color: '#1f8a70',
        weight: 5,
        opacity: 0.78,
      }).addTo(mapRef.current)

      setMetrics((current) => ({
        ...current,
        durationText: `${Math.round(route.duration / 60)} min`,
        instructions: (route.legs?.[0]?.steps || []).slice(0, 8).map(formatStep),
      }))
    } catch {
      if (mountedRef.current) {
        setMetrics((current) => ({ ...current, durationText: '--' }))
      }
    }
  }, [])

  const scheduleRouteLoad = useCallback(
    (a, b) => {
      clearTimeout(routeTimerRef.current)
      routeTimerRef.current = setTimeout(() => loadRoute(a, b), ROUTE_DEBOUNCE_MS)
    },
    [loadRoute],
  )

  const fitMapToPositions = useCallback((force = false) => {
    const map = mapRef.current
    const activeSession = sessionRef.current
    const me = currentUserRef.current
    if (!map || !activeSession || !me) return
    if (!force && (userInteractedRef.current || initialFitDoneRef.current)) return

    const mine = positionsRef.current[String(me.id)]
    const peer = positionsRef.current[String(activeSession.peer.id)]

    if (mine && peer) {
      const latA = Number(mine.latitude)
      const lngA = Number(mine.longitude)
      const latB = Number(peer.latitude)
      const lngB = Number(peer.longitude)

      if (
        haversineMeters(
          { latitude: latA, longitude: lngA },
          { latitude: latB, longitude: lngB },
        ) < IDENTICAL_THRESHOLD_M
      ) {
        map.setView([latA, lngA], FIT_SINGLE_ZOOM)
      } else {
        map.fitBounds(
          L.latLngBounds([
            [latA, lngA],
            [latB, lngB],
          ]),
          { padding: FIT_PADDING, maxZoom: FIT_MAX_ZOOM },
        )
      }
      initialFitDoneRef.current = true
      return
    }

    const single = mine || peer
    if (single) {
      map.setView([Number(single.latitude), Number(single.longitude)], FIT_SINGLE_ZOOM)
    }
  }, [])

  const updateOverlay = useCallback(() => {
    const map = mapRef.current
    const activeSession = sessionRef.current
    const me = currentUserRef.current
    if (!map || !activeSession || !me) return

    const mine = positionsRef.current[String(me.id)]
    const peer = positionsRef.current[String(activeSession.peer.id)]

    setMetrics((current) => ({
      ...current,
      hasMine: Boolean(mine),
      hasPeer: Boolean(peer),
      distanceText: mine && peer ? formatDistance(haversineMeters(mine, peer)) : 'En attente...',
    }))

    if (!mine || !peer) return

    const points = [
      [mine.latitude, mine.longitude],
      [peer.latitude, peer.longitude],
    ]

    if (!connectorLineRef.current) {
      connectorLineRef.current = L.polyline(points, {
        color: '#263238',
        weight: 2,
        dashArray: '8 8',
        opacity: 0.55,
      }).addTo(map)
    } else {
      connectorLineRef.current.setLatLngs(points)
    }

    scheduleRouteLoad(mine, peer)
  }, [scheduleRouteLoad])

  const applyPosition = useCallback(
    (userId, user, position, { animate = true } = {}) => {
      if (!position || position.latitude == null || position.longitude == null) return

      const latitude = Number(position.latitude)
      const longitude = Number(position.longitude)
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return

      const map = mapRef.current
      if (!map) return

      const normalizedUserId = String(userId)
      const previous = positionsRef.current[normalizedUserId]
      if (previous) {
        const newTs = Number(position.timestamp)
        const oldTs =
          Number(previous.timestamp) || Number(new Date(previous.updatedAt || 0).getTime()) || 0
        if (Number.isFinite(newTs) && Number.isFinite(oldTs) && oldTs > 0 && newTs < oldTs) {
          return
        }
      }

      participantUsersRef.current[normalizedUserId] = user
      positionsRef.current[normalizedUserId] = {
        userId: Number(userId),
        latitude,
        longitude,
        accuracy: position.accuracy,
        timestamp: Number(position.timestamp) || undefined,
        updatedAt: position.updatedAt || new Date().toISOString(),
      }

      if (!markersRef.current[normalizedUserId]) {
        markersRef.current[normalizedUserId] = L.marker([latitude, longitude], {
          icon: L.divIcon({
            className: 'user-marker',
            html: markerHtml(user, colorForUser(userId)),
            iconSize: [54, 54],
            iconAnchor: [27, 27],
          }),
        })
          .addTo(map)
          .bindPopup(`${escapeHtml(user?.prenom || '')} ${escapeHtml(user?.nom || '')}`)
      } else {
        animateMarkerTo(normalizedUserId, [latitude, longitude], animate)
      }

      updateOverlay()
      fitMapToPositions()
    },
    [animateMarkerTo, colorForUser, fitMapToPositions, updateOverlay],
  )

  const applyRemotePosition = useCallback(
    (payload) => {
      const key = String(payload?.userId)
      const user = participantUsersRef.current[key]
      if (!user) return
      applyPosition(payload.userId, user, payload)
    },
    [applyPosition],
  )

  const getPosition = useCallback((userId) => positionsRef.current[String(userId)], [])

  useEffect(() => {
    if (containerRef.current && !mapRef.current) {
      const map = L.map(containerRef.current, {
        zoomControl: false,
        center: DEFAULT_MAP_CENTER,
        zoom: DEFAULT_MAP_ZOOM,
      })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map)
      L.control.zoom({ position: 'bottomright' }).addTo(map)

      map.on('dragstart', () => {
        userInteractedRef.current = true
      })
      map.on('zoomstart', () => {
        userInteractedRef.current = true
      })

      mapRef.current = map
      const timer = setTimeout(() => map.invalidateSize(), 250)

      return () => {
        clearTimeout(timer)
        clearTimeout(routeTimerRef.current)
        Object.values(animationsRef.current).forEach((id) => cancelAnimationFrame(id))
        animationsRef.current = {}
        if (routeLineRef.current) routeLineRef.current.remove()
        if (connectorLineRef.current) connectorLineRef.current.remove()
        routeLineRef.current = null
        connectorLineRef.current = null
        map.remove()
        mapRef.current = null
        markersRef.current = {}
        positionsRef.current = {}
        initialFitDoneRef.current = false
        userInteractedRef.current = false
      }
    }
    return undefined
  }, [containerRef])

  useEffect(() => {
    if (!session?.id) return
    if (lastSessionIdRef.current === session.id) return
    lastSessionIdRef.current = session.id

    if (routeLineRef.current) routeLineRef.current.remove()
    if (connectorLineRef.current) connectorLineRef.current.remove()
    routeLineRef.current = null
    connectorLineRef.current = null
    Object.values(markersRef.current).forEach((marker) => marker.remove())
    markersRef.current = {}
    positionsRef.current = {}
    initialFitDoneRef.current = false
    userInteractedRef.current = false
    setMetrics(INITIAL_METRICS)
  }, [session])

  return {
    metrics,
    applyPosition,
    applyRemotePosition,
    fitMapToPositions,
    getPosition,
  }
}
