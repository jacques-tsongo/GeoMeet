import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Crosshair,
  MapPin,
  PanelLeft,
  Power,
  Radio,
  Route,
  Timer,
  Users,
  X,
} from 'lucide-react'
import { Avatar } from '../components/common/Avatar'
import { Button } from '../components/common/Button'
import { Modal } from '../components/common/Modal'
import { Spinner } from '../components/common/Spinner'
import { StateBadge } from '../components/common/StateBadge'
import { useAuth } from '../hooks/useAuth'
import { useMeetingMap } from '../hooks/useMeetingMap'
import { useSocket } from '../hooks/useSocket'
import { useToast } from '../hooks/useToast'
import { meetingService } from '../services/meetingService'
import { displayName, formatTime, haversineMeters } from '../lib/utils'

const GPS_MESSAGES = {
  1: "Géolocalisation refusée : GeoMeet a besoin de votre localisation pour partager votre position avec l'autre participant.",
  2: 'Position indisponible pour le moment. Réessayez.',
  3: 'Délai de géolocalisation dépassé.',
}

const MIN_MOVE_METERS = 3
const MAX_IDLE_MS = 10000
const REFRESH_ON_VISIBLE_MS = 15000

export function MeetingPage() {
  const { user } = useAuth()
  const { socket } = useSocket()
  const toast = useToast()
  const navigate = useNavigate()
  const params = useParams()
  const [searchParams] = useSearchParams()
  const sessionId = params.sessionId || searchParams.get('session')

  const containerRef = useRef(null)
  const watchIdRef = useRef(null)
  const joinedRef = useRef(false)
  const joiningRef = useRef(false)
  const firstLiveFixPendingRef = useRef(true)
  const lastSentPositionRef = useRef(null)
  const lastSentAtRef = useRef(0)
  const hasSentAnyPositionRef = useRef(false)
  const lastFixRef = useRef(null)

  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(sessionId))
  const [error, setError] = useState(() =>
    sessionId ? '' : 'Aucune session de rencontre indiquée.',
  )
  const [ending, setEnding] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [connected, setConnected] = useState(Boolean(socket?.connected))

  const {
    metrics,
    applyPosition,
    applyRemotePosition,
    fitMapToPositions,
    mapStatus,
  } = useMeetingMap({ containerRef, currentUser: user, session })

  useEffect(() => {
    if (!sessionId) return undefined

    let cancelled = false
    meetingService
      .getSession(sessionId)
      .then((data) => {
        if (!cancelled) setSession(data)
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(
            requestError.friendlyMessage ||
              requestError.response?.data?.message ||
              'Session introuvable.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [sessionId])

  useEffect(() => {
    joinedRef.current = false
    firstLiveFixPendingRef.current = true
    lastSentPositionRef.current = null
    lastSentAtRef.current = 0
    hasSentAnyPositionRef.current = false
    lastFixRef.current = null
  }, [session?.id])

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
  }, [])

  const startWatching = useCallback(() => {
    if (watchIdRef.current !== null) return
    if (!navigator.geolocation) {
      setGpsError("La géolocalisation n'est pas disponible dans ce navigateur.")
      return
    }
    if (!session || !user) return

    setGpsError('')
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const payload = {
          sessionId: session.id,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        }

        // Dernière mesure GPS réelle : seule source autorisée pour renvoyer
        // une position au partenaire (jamais un point lu en base).
        lastFixRef.current = payload
        applyPosition(user.id, user, payload, { animate: false })

        const moved = lastSentPositionRef.current
          ? haversineMeters(lastSentPositionRef.current, payload)
          : Infinity
        const idle = lastSentAtRef.current ? Date.now() - lastSentAtRef.current : Infinity

        if (!firstLiveFixPendingRef.current && moved < MIN_MOVE_METERS && idle < MAX_IDLE_MS) {
          return
        }

        firstLiveFixPendingRef.current = false
        hasSentAnyPositionRef.current = true
        lastSentPositionRef.current = {
          latitude: payload.latitude,
          longitude: payload.longitude,
        }
        lastSentAtRef.current = Date.now()
        socket?.emit('location:update', payload)
      },
      (geolocationError) => {
        setGpsError(GPS_MESSAGES[geolocationError.code] || 'Erreur de géolocalisation.')
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 },
    )
  }, [session, user, applyPosition, socket])

  const handleVisibilityChange = useCallback(() => {
    if (document.visibilityState !== 'visible' || watchIdRef.current === null) return
    if (!session || !user) return

    // On se base uniquement sur la dernière vraie mesure GPS connue.
    const lastFix = lastFixRef.current
    const age = lastFix ? Date.now() - Number(lastFix.timestamp || 0) : Infinity
    if (Number.isFinite(age) && age < REFRESH_ON_VISIBLE_MS) return

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const payload = {
          sessionId: session.id,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        }
        lastFixRef.current = payload
        applyPosition(user.id, user, payload, { animate: false })
        firstLiveFixPendingRef.current = false
        hasSentAnyPositionRef.current = true
        lastSentPositionRef.current = {
          latitude: payload.latitude,
          longitude: payload.longitude,
        }
        lastSentAtRef.current = Date.now()
        socket?.emit('location:update', payload)
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 },
    )
  }, [session, user, applyPosition, socket])

  const joinSession = useCallback(() => {
    if (!socket || !session || !user) return Promise.resolve()
    if (joinedRef.current || joiningRef.current) return Promise.resolve()

    joiningRef.current = true

    return new Promise((resolve, reject) => {
      socket.emit('meeting:join', session.id, (response) => {
        joiningRef.current = false

        if (!response || !response.ok) {
          reject(new Error(response?.message || 'Session non autorisée.'))
          return
        }

        joinedRef.current = true

        // Le serveur ne renvoie que la position RÉCENTE du partenaire (ou null).
        // Sa propre position ne vient jamais de la base : uniquement du GPS.
        const partnerLocation = response.partnerLocation
        if (partnerLocation && partnerLocation.latitude != null) {
          applyPosition(
            session.peer.id,
            session.peer,
            {
              latitude: Number(partnerLocation.latitude),
              longitude: Number(partnerLocation.longitude),
              accuracy: partnerLocation.accuracy,
              timestamp: partnerLocation.timestamp,
            },
            { animate: false },
          )
        }

        fitMapToPositions()
        startWatching()
        resolve()
      })
    })
  }, [socket, session, user, applyPosition, fitMapToPositions, startWatching])

  useEffect(() => {
    if (!socket || !session || !user) return undefined

    const handleConnect = () => {
      setConnected(true)
      joinSession().catch(() => {})
    }

    const handleDisconnect = () => {
      setConnected(false)
      joinedRef.current = false
    }

    const handleLocation = (payload) => {
      applyRemotePosition(payload)
    }

    const handlePeerJoined = (payload) => {
      if (!payload || Number(payload.userId) === Number(user.id)) return

      // On renvoie la dernière vraie mesure GPS si elle date de 30 s ou moins,
      // avec son timestamp d'origine. Sinon, on fait UNE mesure fraîche.
      const lastFix = lastFixRef.current
      const age = lastFix ? Date.now() - Number(lastFix.timestamp || 0) : Infinity
      if (lastFix && Number.isFinite(age) && age <= 30000) {
        socket.emit('location:update', lastFix)
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const freshPayload = {
            sessionId: session.id,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          }
          lastFixRef.current = freshPayload
          applyPosition(user.id, user, freshPayload, { animate: false })
          socket.emit('location:update', freshPayload)
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 },
      )
    }

    const handleEnded = () => {
      stopWatching()
      toast.info('La session est terminée.')
      navigate('/dashboard')
    }

    const handleLocationError = (payload) => {
      toast.error(payload?.message || 'Position non envoyée.')
    }

    queueMicrotask(() => setConnected(socket.connected))
    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('location-update', handleLocation)
    socket.on('meeting:peer-joined', handlePeerJoined)
    socket.on('meeting:ended', handleEnded)
    socket.on('location:error', handleLocationError)

    joinSession().catch((joinError) => {
      setError(joinError.message || 'Impossible de rejoindre la session.')
      setLoading(false)
    })

    return () => {
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('location-update', handleLocation)
      socket.off('meeting:peer-joined', handlePeerJoined)
      socket.off('meeting:ended', handleEnded)
      socket.off('location:error', handleLocationError)
    }
  }, [
    socket,
    session,
    user,
    joinSession,
    applyPosition,
    applyRemotePosition,
    stopWatching,
    toast,
    navigate,
  ])

  useEffect(() => {
    window.addEventListener('pagehide', stopWatching)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('pagehide', stopWatching)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      stopWatching()
    }
  }, [stopWatching, handleVisibilityChange])

  const handleEndSession = async () => {
    if (!session) return

    setEnding(true)
    try {
      await meetingService.endSession(session.id)
      toast.info('La session est terminée.')
    } catch (endError) {
      toast.error(endError.friendlyMessage || 'La session a peut-être déjà été terminée.')
    } finally {
      setEnding(false)
      setConfirmOpen(false)
      stopWatching()
      navigate('/dashboard')
    }
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-slate-200">
      <div ref={containerRef} className="absolute inset-0 z-0" aria-label="Carte de la rencontre" />

      {session && !mapStatus.hasView && !mapStatus.degraded && !mapStatus.offline ? (
        <div className="pointer-events-none absolute inset-0 z-[540] flex items-center justify-center px-6">
          <div className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/90 px-4 py-3 text-sm font-semibold text-slate-600 shadow-float backdrop-blur-xl">
            <Spinner className="size-4" />
            En attente des positions GPS...
          </div>
        </div>
      ) : null}

      {mapStatus.hasView && mapStatus.loading > 0 && !mapStatus.degraded && !mapStatus.offline ? (
        <div
          role="status"
          className="pointer-events-none absolute bottom-20 left-1/2 z-[560] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/60 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-float backdrop-blur-xl"
        >
          <Spinner className="size-3.5" />
          Chargement de la carte...
        </div>
      ) : null}

      {mapStatus.degraded || mapStatus.offline ? (
        <div
          role="status"
          className="absolute left-1/2 top-20 z-[610] flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-2 text-xs font-semibold text-amber-800 shadow-float backdrop-blur-xl"
        >
          <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {mapStatus.offline
              ? 'Connexion réseau indisponible.'
              : 'Cartographie momentanément indisponible.'}
          </span>
          <button
            type="button"
            onClick={mapStatus.retryTiles}
            disabled={mapStatus.offline}
            className="rounded-lg px-2 py-1 font-bold underline decoration-amber-400 underline-offset-2 hover:bg-amber-100 disabled:opacity-50"
          >
            Réessayer
          </button>
        </div>
      ) : null}

      {session ? (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-[600] p-3 sm:p-4">
          <div className="pointer-events-auto mx-auto flex max-w-6xl items-center gap-2 rounded-2xl border border-white/60 bg-white/85 px-3 py-2 shadow-float ring-1 ring-black/5 backdrop-blur-xl sm:gap-3">
            <Button
              as={Link}
              to="/dashboard"
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              aria-label="Retour au tableau de bord"
              className="px-2"
            />

            <Avatar user={session.peer} size="sm" />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-bold text-slate-900">
                {displayName(session.peer)}
              </p>
              <p className="text-xs text-slate-500">
                Rencontre · {formatTime(session.started_at) || 'à l’instant'}
              </p>
            </div>

            <StateBadge state={session.state} className="hidden sm:inline-flex" />

            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                connected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`}
              />
              {connected ? 'Temps réel' : 'Reconnexion...'}
            </span>

            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={PanelLeft}
                onClick={() => setSidebarOpen((current) => !current)}
                className="lg:hidden"
                aria-label="Afficher ou masquer le panneau"
              />
              <Button
                variant="danger"
                size="sm"
                icon={Power}
                onClick={() => setConfirmOpen(true)}
              >
                <span className="hidden sm:inline">Terminer</span>
              </Button>
            </div>
          </div>
        </header>
      ) : null}

      {session ? (
        <aside
          className={`thin-scrollbar absolute bottom-3 left-3 right-3 z-[550] max-h-[64dvh] flex-col overflow-y-auto rounded-2xl border border-white/60 bg-white/90 p-4 shadow-float backdrop-blur-xl lg:bottom-6 lg:left-6 lg:right-auto lg:max-h-[calc(100dvh-8rem)] lg:w-80 ${
            sidebarOpen ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="font-display text-base font-extrabold tracking-tight text-ink-950">
                Localisation en direct
              </h1>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                <Radio className={`size-3.5 ${connected ? 'text-emerald-500' : 'text-amber-500'}`} />
                {connected ? 'Connecté à la session' : 'Reconnexion en cours...'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 lg:hidden"
              aria-label="Fermer le panneau"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 px-3 py-2.5 text-white">
              <span
                className="pointer-events-none absolute -right-4 -top-4 size-12 rounded-full bg-white/10 blur-md"
                aria-hidden="true"
              />
              <p className="relative flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-brand-100">
                <Route className="size-3" aria-hidden="true" />
                Distance directe
              </p>
              <p className="relative mt-1 font-display text-lg font-extrabold">{metrics.distanceText}</p>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-inset ring-slate-200/60">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                <Timer className="size-3" aria-hidden="true" />
                Temps estimé
              </p>
              <p className="mt-1 font-display text-lg font-extrabold text-slate-800">{metrics.durationText}</p>
            </div>
          </div>

          {gpsError ? (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>{gpsError}</p>
            </div>
          ) : null}

          <div className="mt-4 space-y-2">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              <Users className="size-3" aria-hidden="true" />
              Participants
            </p>

            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5">
              <span className="relative">
                <span className="block rounded-full ring-2 ring-[#1971c2]">
                  <Avatar user={user} size="sm" />
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-white ${
                    metrics.hasMine ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-950">
                  {displayName(user)}{' '}
                  <span className="text-xs font-medium text-slate-400">(vous)</span>
                </p>
                <p className="text-xs text-slate-500">
                  {metrics.hasMine ? 'Position transmise' : 'Recherche du GPS...'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5">
              <span className="relative">
                <span className="block rounded-full ring-2 ring-[#d94848]">
                  <Avatar user={session.peer} size="sm" />
                </span>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-white ${
                    metrics.hasPeer ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-950">
                  {displayName(session.peer)}
                </p>
                <p className="text-xs text-slate-500">
                  {metrics.hasPeer ? 'Position reçue' : 'En attente de sa position...'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
              <MapPin className="size-3" aria-hidden="true" />
              Itinéraire
            </p>
            {metrics.instructions.length ? (
              <ol className="relative mt-2 space-y-3">
                {metrics.instructions.map((step, index) => (
                  <li key={`${index}-${step}`} className="relative flex items-start gap-2 text-xs leading-5">
                    <span className="relative z-10 mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[10px] font-bold text-brand-700 ring-1 ring-inset ring-brand-100">
                      {index + 1}
                    </span>
                    <span className="text-slate-600">{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-500">
                L&apos;itinéraire apparaîtra dès que les deux positions seront connues.
              </p>
            )}
          </div>

          <Button
            variant="danger"
            icon={Power}
            onClick={() => setConfirmOpen(true)}
            className="mt-4 w-full"
          >
            Terminer la session
          </Button>
        </aside>
      ) : null}

      <button
        type="button"
        onClick={() => fitMapToPositions(true)}
        className={`absolute bottom-4 right-3 z-[560] flex size-11 items-center justify-center rounded-full bg-white text-brand-700 shadow-float ring-1 ring-slate-200 transition hover:bg-brand-50 lg:bottom-6 lg:right-6 ${
          sidebarOpen ? 'hidden lg:flex' : 'flex'
        }`}
        title="Recadrer la carte sur les deux positions"
        aria-label="Recadrer la carte sur les deux positions"
      >
        <Crosshair className="size-5" aria-hidden="true" />
      </button>

      {loading ? (
        <div className="absolute inset-0 z-[800] flex flex-col items-center justify-center gap-4 bg-[#f5f8f7]/90 px-6 text-center backdrop-blur">
          <div className="relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-float">
            <MapPin className="size-8" aria-hidden="true" />
            <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-400/40" />
          </div>
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Spinner className="size-4" />
            Connexion à la session...
          </p>
        </div>
      ) : null}

      {!loading && error ? (
        <div className="absolute inset-0 z-[800] flex items-center justify-center bg-slate-950/50 px-6 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-float">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-slate-900">Session indisponible</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">{error}</p>
            <Button as={Link} to="/dashboard" icon={ArrowLeft} className="mt-5 w-full">
              Retour au tableau de bord
            </Button>
          </div>
        </div>
      ) : null}

      <Modal
        open={confirmOpen}
        onClose={() => {
          if (!ending) setConfirmOpen(false)
        }}
        title="Terminer la rencontre ?"
        description="Le partage de position s'arrêtera immédiatement pour les deux participants."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={ending}
            >
              Annuler
            </Button>
            <Button variant="danger" icon={Power} loading={ending} onClick={handleEndSession}>
              Terminer la session
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-slate-600">
          Vous pourrez toujours envoyer une nouvelle demande de rencontre depuis votre tableau de
          bord.
        </p>
      </Modal>
    </div>
  )
}
