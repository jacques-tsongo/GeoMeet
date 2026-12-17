import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { escapeHtml, getInitials, haversineMeters } from '../lib/utils'

const TILE_URL =
  import.meta.env.VITE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  import.meta.env.VITE_TILE_ATTRIBUTION ||
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://www.openstreetmap.org/fixthemap">Signaler un problème</a>'
const MAX_TILE_ZOOM = 19
const KEEP_TILE_BUFFER = 4
const PROVIDER_FAILURE_THRESHOLD = 4

const FIT_PADDING = [80, 80]
const FIT_MAX_ZOOM = 16
const FIT_SINGLE_ZOOM = 15
const IDENTICAL_THRESHOLD_M = 2
const MARKER_ANIM_MS = 600
const ROUTE_DEBOUNCE_MS = 800
const ROUTE_MAX_WAIT_MS = 5000
const ROUTE_KEY_PRECISION = 3
const ROUTE_SIMPLIFIED_ABOVE_M = 50000

const INITIAL_TILE_STATE = {
  hasView: false,
  loading: 0,
  loaded: 0,
  failed: 0,
  degraded: false,
  offline: false,
}

const INITIAL_METRICS = {
  distanceText: 'En attente...',
  durationText: '--',
  instructions: [],
  hasMine: false,
  hasPeer: false,
}

function reportMapError(kind, error) {
  console.error(`[GeoMeet][carte] ${kind}`, error)
}

function roundCoord(value) {
  const factor = 10 ** ROUTE_KEY_PRECISION
  return Math.round(Number(value) * factor) / factor
}

function routeKey(a, b) {
  return `${roundCoord(a.latitude)},${roundCoord(a.longitude)}:${roundCoord(b.latitude)},${roundCoord(b.longitude)}`
}

function fitPadding(map) {
  const size = map.getSize()
  if (!size) return FIT_PADDING
  return [
    Math.max(24, Math.min(FIT_PADDING[0], Math.round(size.x * 0.12))),
    Math.max(24, Math.min(FIT_PADDING[1], Math.round(size.y * 0.12))),
  ]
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
  const inner = `<span>${escapeHtml(getInitials(user))}</span>`
  return `<div class="user-marker__bubble" style="--marker-color:${color}"><span class="user-marker__pulse"></span><span class="user-marker__inner">${inner}</span></div>`
}

export function useMeetingMap({ containerRef, currentUser, session }) {
  const [metrics, setMetrics] = useState(INITIAL_METRICS)
  const [tileState, setTileState] = useState(INITIAL_TILE_STATE)

  const mapRef = useRef(null)
  const tileLayerRef = useRef(null)
  const pendingTilesRef = useRef(new Set())
  const statusRef = useRef({ ...INITIAL_TILE_STATE })
  const markersRef = useRef({})
  const positionsRef = useRef({})
  const participantUsersRef = useRef({})
  const animationsRef = useRef({})
  const routeLineRef = useRef(null)
  const connectorLineRef = useRef(null)
  const routeTimerRef = useRef(null)
  const routeRequestRef = useRef(null)
  const routeSequenceRef = useRef(0)
  const routeLastRunRef = useRef(0)
  const lastRouteKeyRef = useRef(null)
  const initialFitDoneRef = useRef(false)
  const bothFitDoneRef = useRef(false)
  const singleFitDoneRef = useRef(false)
  const lastFitKeyRef = useRef(null)
  const userInteractedRef = useRef(false)
  const currentUserRef = useRef(currentUser)
  const sessionRef = useRef(session)
  const mountedRef = useRef(true)
  const lastSessionIdRef = useRef(null)

  const publishStatus = useCallback((patch) => {
    const next = { ...statusRef.current, ...patch }
    statusRef.current = next
    if (mountedRef.current) setTileState(next)
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    currentUserRef.current = currentUser
    if (currentUser) participantUsersRef.current[String(currentUser.id)] = currentUser
  }, [currentUser])

  useEffect(() => {
    sessionRef.current = session
    if (session?.peer) participantUsersRef.current[String(session.peer.id)] = session.peer
  }, [session])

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

  const loadRoute = useCallback(async (a, b, key, sequence) => {
    if (routeRequestRef.current) routeRequestRef.current.abort()
    const controller = new AbortController()
    routeRequestRef.current = controller

    const meters = haversineMeters(a, b)
    const overview = meters > ROUTE_SIMPLIFIED_ABOVE_M ? 'simplified' : 'full'
    const url = `https://router.project-osrm.org/route/v1/foot/${a.longitude},${a.latitude};${b.longitude},${b.latitude}?overview=${overview}&geometries=geojson&steps=true&language=fr`
    let httpStatus = null

    try {
      const response = await fetch(url, { signal: controller.signal })
      httpStatus = response.status
      if (!response.ok) throw new Error('Réponse HTTP invalide')

      const data = await response.json()
      const route = data.routes && data.routes[0]
      if (
        !route?.geometry?.coordinates ||
        sequence !== routeSequenceRef.current ||
        key !== lastRouteKeyRef.current ||
        !mountedRef.current ||
        !mapRef.current
      ) {
        return
      }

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
    } catch (error) {
      if (error?.name === 'AbortError' || sequence !== routeSequenceRef.current) return
      console.warn('[GeoMeet][itinéraire] Échec du calcul', {
        httpStatus,
        reason: httpStatus === null ? 'réseau ou réponse invalide' : 'requête refusée',
      })
      if (routeLineRef.current) routeLineRef.current.remove()
      routeLineRef.current = null
      if (mountedRef.current) {
        setMetrics((current) => ({ ...current, durationText: '--', instructions: [] }))
      }
    }
  }, [])

  const scheduleRouteLoad = useCallback(
    (a, b) => {
      const key = routeKey(a, b)
      if (key === lastRouteKeyRef.current) return

      const elapsed = Date.now() - routeLastRunRef.current
      const delay = Math.min(ROUTE_DEBOUNCE_MS, Math.max(0, ROUTE_MAX_WAIT_MS - elapsed))
      clearTimeout(routeTimerRef.current)
      routeTimerRef.current = setTimeout(() => {
        routeLastRunRef.current = Date.now()
        lastRouteKeyRef.current = key
        const sequence = ++routeSequenceRef.current
        loadRoute(a, b, key, sequence)
      }, delay)
    },
    [loadRoute],
  )

  const fitMapToPositions = useCallback(
    (force = false) => {
      const map = mapRef.current
      const activeSession = sessionRef.current
      const me = currentUserRef.current
      if (!map || !activeSession || !me) return
      if (!force && userInteractedRef.current) return

      const mine = positionsRef.current[String(me.id)]
      const peer = positionsRef.current[String(activeSession.peer.id)]
      if (!mine && !peer) return

      try {
        if (mine && peer) {
          const latA = Number(mine.latitude)
          const lngA = Number(mine.longitude)
          const latB = Number(peer.latitude)
          const lngB = Number(peer.longitude)
          if (![latA, lngA, latB, lngB].every(Number.isFinite)) return

          if (
            haversineMeters(
              { latitude: latA, longitude: lngA },
              { latitude: latB, longitude: lngB },
            ) < IDENTICAL_THRESHOLD_M
          ) {
            if (!force && initialFitDoneRef.current) return
            map.setView([latA, lngA], FIT_SINGLE_ZOOM)
            initialFitDoneRef.current = true
          } else {
            const key = `both:${roundCoord(latA)},${roundCoord(lngA)},${roundCoord(latB)},${roundCoord(lngB)}`
            if (!force && bothFitDoneRef.current) return
            map.fitBounds(
              L.latLngBounds([
                [latA, lngA],
                [latB, lngB],
              ]),
              { padding: fitPadding(map), maxZoom: FIT_MAX_ZOOM },
            )
            initialFitDoneRef.current = true
            bothFitDoneRef.current = true
            lastFitKeyRef.current = key
          }
        } else {
          const single = mine || peer
          const lat = Number(single.latitude)
          const lng = Number(single.longitude)
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
          const key = `single:${roundCoord(lat)},${roundCoord(lng)}`
          if (!force && (singleFitDoneRef.current || lastFitKeyRef.current === key)) return
          map.setView([lat, lng], FIT_SINGLE_ZOOM)
          singleFitDoneRef.current = true
          lastFitKeyRef.current = key
        }

        if (tileLayerRef.current && !map.hasLayer(tileLayerRef.current)) {
          tileLayerRef.current.addTo(map)
        }
        map.invalidateSize({ animate: false, pan: false })
        publishStatus({ hasView: true })
      } catch (error) {
        reportMapError('cadrage de la carte', error)
      }
    },
    [publishStatus],
  )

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

  const retryTiles = useCallback(() => {
    const layer = tileLayerRef.current
    if (!layer || !statusRef.current.hasView) return
    pendingTilesRef.current.clear()
    publishStatus({ loading: 0, failed: 0, degraded: false })
    try {
      layer.redraw()
    } catch (error) {
      reportMapError('rechargement des tuiles', error)
    }
  }, [publishStatus])

  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return undefined

    let map
    try {
      map = L.map(container, { zoomControl: false })
    } catch (error) {
      reportMapError('initialisation', error)
      return undefined
    }
    mapRef.current = map
    const pendingTiles = pendingTilesRef.current

    if (!['{z}', '{x}', '{y}'].every((token) => TILE_URL.includes(token))) {
      reportMapError(
        'configuration du fournisseur de tuiles',
        new Error('URL de tuiles invalide (jokers {z}/{x}/{y} absents)'),
      )
    }

    const tiles = L.tileLayer(TILE_URL, {
      maxZoom: MAX_TILE_ZOOM,
      attribution: TILE_ATTRIBUTION,
      updateWhenIdle: true,
      updateWhenZooming: false,
      keepBuffer: KEEP_TILE_BUFFER,
    })
    tileLayerRef.current = tiles

    tiles.on('tileloadstart', ({ tile }) => {
      pendingTiles.add(tile)
      publishStatus({ loading: pendingTiles.size })
    })
    tiles.on('tileload', ({ tile }) => {
      pendingTiles.delete(tile)
      publishStatus({
        loading: pendingTiles.size,
        loaded: statusRef.current.loaded + 1,
      })
    })
    tiles.on('tileunload', ({ tile }) => {
      if (pendingTiles.delete(tile)) {
        publishStatus({ loading: pendingTiles.size })
      }
    })
    tiles.on('tileerror', ({ tile, coords }) => {
      pendingTiles.delete(tile)
      const failed = statusRef.current.failed + 1
      publishStatus({ loading: pendingTiles.size, failed })
      console.warn('[GeoMeet][tuiles] Échec de chargement', {
        zoom: coords?.z,
        tile: `${coords?.x}/${coords?.y}`,
        failedTotal: failed,
      })
      if (failed >= PROVIDER_FAILURE_THRESHOLD && !statusRef.current.degraded) {
        publishStatus({ degraded: true })
        console.error(
          '[GeoMeet][tuiles] Fournisseur indisponible ou limité : vérifier la connectivité et les limites du fournisseur.',
        )
      }
    })

    try {
      // Les tuiles démarrent uniquement lorsqu'une première position réelle
      // permet de definir une vue pertinente pour la session.
      L.control.zoom({ position: 'bottomright' }).addTo(map)
    } catch (error) {
      reportMapError('ajout des calques', error)
    }

    map.on('dragstart', () => {
      userInteractedRef.current = true
    })
    map.on('zoomstart', () => {
      userInteractedRef.current = true
    })

    const handleOffline = () => {
      publishStatus({ offline: true })
      console.warn('[GeoMeet][carte] Connexion réseau perdue.')
    }
    const handleOnline = () => publishStatus({ offline: false })
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    publishStatus({ offline: !navigator.onLine })

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
      clearTimeout(routeTimerRef.current)
      if (routeRequestRef.current) {
        routeRequestRef.current.abort()
        routeRequestRef.current = null
      }
      routeSequenceRef.current += 1
      Object.values(animationsRef.current).forEach((id) => cancelAnimationFrame(id))
      animationsRef.current = {}
      if (routeLineRef.current) routeLineRef.current.remove()
      if (connectorLineRef.current) connectorLineRef.current.remove()
      routeLineRef.current = null
      connectorLineRef.current = null
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      pendingTiles.clear()
      markersRef.current = {}
      positionsRef.current = {}
      initialFitDoneRef.current = false
      bothFitDoneRef.current = false
      singleFitDoneRef.current = false
      lastFitKeyRef.current = null
      lastRouteKeyRef.current = null
      userInteractedRef.current = false
      lastSessionIdRef.current = null
    }
  }, [containerRef, publishStatus])

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return undefined

    let frame = 0
    let lastWidth = container.clientWidth
    let lastHeight = container.clientHeight

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      const width = Math.round(rect.width)
      const height = Math.round(rect.height)
      if (width === lastWidth && height === lastHeight) return
      lastWidth = width
      lastHeight = height

      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        const map = mapRef.current
        if (!map) return
        try {
          map.invalidateSize({ animate: false, pan: false })
        } catch (error) {
          reportMapError('redimensionnement', error)
        }
      })
    })

    observer.observe(container)
    return () => {
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [containerRef])

  useEffect(() => {
    if (!session?.id) return
    if (lastSessionIdRef.current === session.id) return
    lastSessionIdRef.current = session.id

    clearTimeout(routeTimerRef.current)
    if (routeRequestRef.current) routeRequestRef.current.abort()
    routeSequenceRef.current += 1
    routeLastRunRef.current = 0
    lastRouteKeyRef.current = null

    if (routeLineRef.current) routeLineRef.current.remove()
    if (connectorLineRef.current) connectorLineRef.current.remove()
    routeLineRef.current = null
    connectorLineRef.current = null
    Object.values(markersRef.current).forEach((marker) => marker.remove())
    markersRef.current = {}
    positionsRef.current = {}
    pendingTilesRef.current.clear()
    initialFitDoneRef.current = false
    bothFitDoneRef.current = false
    singleFitDoneRef.current = false
    lastFitKeyRef.current = null
    userInteractedRef.current = false
    publishStatus({
      ...INITIAL_TILE_STATE,
      hasView: statusRef.current.hasView,
      offline: statusRef.current.offline,
    })
    setMetrics(INITIAL_METRICS)
  }, [session, publishStatus])

  const mapStatus = useMemo(() => ({ ...tileState, retryTiles }), [tileState, retryTiles])

  return {
    metrics,
    applyPosition,
    applyRemotePosition,
    fitMapToPositions,
    getPosition,
    mapStatus,
  }
}
