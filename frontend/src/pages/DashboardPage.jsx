import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  Inbox,
  MapPinned,
  Radio,
  RefreshCw,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { Button } from '../components/common/Button'
import { Reveal } from '../components/common/Reveal'
import { DashboardPanel } from '../components/dashboard/DashboardPanel'
import { RequestBanner } from '../components/dashboard/RequestBanner'
import { RequestCard } from '../components/dashboard/RequestCard'
import { SearchPanel } from '../components/dashboard/SearchPanel'
import { SessionCard } from '../components/dashboard/SessionCard'
import { useAuth } from '../hooks/useAuth'
import { useSocket } from '../hooks/useSocket'
import { useToast } from '../hooks/useToast'
import { meetingService } from '../services/meetingService'
import { userService } from '../services/userService'
import { displayName } from '../lib/utils'

function PanelSkeleton() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {[0, 1].map((row) => (
        <div key={row} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
          <span className="skeleton size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <span className="skeleton block h-3 w-2/3" />
            <span className="skeleton block h-2.5 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const { socket, onlineIds } = useSocket()
  const toast = useToast()
  const navigate = useNavigate()

  const [dashboard, setDashboard] = useState({ received: [], sent: [], activeSessions: [] })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [sendingId, setSendingId] = useState(null)
  const [sentIds, setSentIds] = useState(() => new Set())

  const [responding, setResponding] = useState({})
  const [banner, setBanner] = useState(null)

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    try {
      const data = await meetingService.getDashboard()
      setDashboard({
        received: data.received || [],
        sent: data.sent || [],
        activeSessions: data.activeSessions || [],
      })
      setLoadError('')
    } catch (error) {
      setLoadError(
        error.friendlyMessage || error.response?.data?.message || 'Chargement impossible.',
      )
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    meetingService
      .getDashboard()
      .then((data) => {
        if (cancelled) return
        setDashboard({
          received: data.received || [],
          sent: data.sent || [],
          activeSessions: data.activeSessions || [],
        })
        setLoadError('')
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(
          error.friendlyMessage || error.response?.data?.message || 'Chargement impossible.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!socket) return undefined

    const handleConnect = () => {
      loadDashboard({ silent: true })
    }

    const handleRequest = (request) => {
      setBanner(request)
      toast.info(`${request.sender_prenom || 'Quelqu un'} vous a envoyé une demande.`)
      loadDashboard({ silent: true })
    }

    const handleResponse = ({ request, session }) => {
      if (request?.status === 'accepted') {
        toast.success('Demande acceptée. Ouverture de la carte...')
        if (session) navigate(`/meeting/${session.id}`)
      } else {
        toast.info('Demande refusée.')
        loadDashboard({ silent: true })
      }
    }

    const handleStarted = ({ session }) => {
      if (session?.id) navigate(`/meeting/${session.id}`)
    }

    const handleEnded = () => {
      toast.info('La session est terminée.')
      loadDashboard({ silent: true })
    }

    socket.on('connect', handleConnect)
    socket.on('meeting:request', handleRequest)
    socket.on('meeting:response', handleResponse)
    socket.on('meeting:started', handleStarted)
    socket.on('meeting:ended', handleEnded)

    return () => {
      socket.off('connect', handleConnect)
      socket.off('meeting:request', handleRequest)
      socket.off('meeting:response', handleResponse)
      socket.off('meeting:started', handleStarted)
      socket.off('meeting:ended', handleEnded)
    }
  }, [socket, loadDashboard, navigate, toast])

  const handleQueryChange = (value) => {
    setQuery(value)
    if (hasSearched) {
      setHasSearched(false)
      setResults([])
    }
  }

  const handleSearch = async (event) => {
    event.preventDefault()
    const term = query.trim()
    if (term.length < 2) return

    setSearching(true)
    try {
      const users = await userService.search(term)
      setResults(users)
      setHasSearched(true)
    } catch (error) {
      setResults([])
      setHasSearched(true)
      toast.error(error.friendlyMessage || 'La recherche a échoué.')
    } finally {
      setSearching(false)
    }
  }

  const handleSend = async (target) => {
    setSendingId(target.id)
    try {
      await meetingService.sendRequest(target.id)
      setSentIds((current) => new Set(current).add(target.id))
      toast.success(`Demande envoyée à ${displayName(target)}.`)
      await loadDashboard({ silent: true })
    } catch (error) {
      toast.error(error.friendlyMessage || 'Impossible d envoyer la demande.')
    } finally {
      setSendingId(null)
    }
  }

  const handleRespond = async (requestId, status) => {
    setResponding((current) => ({ ...current, [requestId]: status }))
    try {
      const data = await meetingService.respondToRequest(requestId, status)
      setBanner((current) => (current && current.id === requestId ? null : current))

      if (data.session?.id) {
        toast.success('Demande acceptée. Ouverture de la carte...')
        navigate(`/meeting/${data.session.id}`)
        return
      }

      toast.info('Demande refusée.')
      await loadDashboard({ silent: true })
    } catch (error) {
      toast.error(error.friendlyMessage || 'Impossible de traiter la demande.')
      await loadDashboard({ silent: true })
    } finally {
      setResponding((current) => {
        const next = { ...current }
        delete next[requestId]
        return next
      })
    }
  }

  const pendingReceived = dashboard.received.filter((item) => item.state === 'PENDING').length
  const activeCount = dashboard.activeSessions.length

  const today = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[1.75rem] bg-brand-950 px-5 py-6 text-white shadow-card sm:px-8 sm:py-8">
        <div className="aurora animate-aurora absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="surface-grid-light absolute inset-0 opacity-15" aria-hidden="true" />
        <div
          className="absolute -right-16 -top-20 size-64 rounded-full bg-brand-500/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 left-1/3 size-64 rounded-full bg-sand-400/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-100/90">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Tableau de bord · {today}
            </p>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Bonjour {user?.prenom || ''}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-brand-100/80">
              Recherchez une personne, envoyez une demande et suivez les positions en direct une
              fois la rencontre acceptée.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="ghost"
                size="sm"
                icon={RefreshCw}
                onClick={() => loadDashboard()}
                loading={loading}
                className="bg-white/10 text-white hover:bg-white/15 hover:text-white"
              >
                Actualiser
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-2xl bg-white/[0.08] px-3 py-3 ring-1 ring-inset ring-white/15 backdrop-blur">
              <span className="flex size-7 items-center justify-center rounded-lg bg-white/10 text-sand-300">
                <Inbox className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold">{pendingReceived}</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-100/80">
                En attente
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] px-3 py-3 ring-1 ring-inset ring-white/15 backdrop-blur">
              <span className="flex size-7 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                <Activity className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold">{activeCount}</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-100/80">
                Sessions
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] px-3 py-3 ring-1 ring-inset ring-white/15 backdrop-blur">
              <span className="flex size-7 items-center justify-center rounded-lg bg-white/10 text-brand-200">
                <Radio className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold">{onlineIds.length}</p>
              <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-100/80">
                En ligne
              </p>
            </div>
          </div>
        </div>
      </section>

      {loadError ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <p className="flex-1">{loadError}</p>
          <Button size="sm" variant="outline" icon={RefreshCw} onClick={() => loadDashboard()}>
            Réessayer
          </Button>
        </div>
      ) : null}

      <Reveal>
        <SearchPanel
          query={query}
          onQueryChange={handleQueryChange}
          onSubmit={handleSearch}
          searching={searching}
          results={results}
          hasSearched={hasSearched}
          onSend={handleSend}
          sendingId={sendingId}
          sentIds={sentIds}
        />
      </Reveal>

      <Reveal delay={0.05} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <DashboardPanel
          title="Demandes reçues"
          icon={Inbox}
          count={dashboard.received.length}
          className="min-h-64"
        >
          {loading ? (
            <PanelSkeleton />
          ) : dashboard.received.length ? (
            dashboard.received.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                type="received"
                onRespond={handleRespond}
                busy={responding[request.id]}
              />
            ))
          ) : (
            <EmptyState
              icon={Inbox}
              title="Aucune demande reçue"
              description="Les demandes de rencontre apparaîtront ici."
              compact
            />
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Demandes envoyées"
          icon={Send}
          count={dashboard.sent.length}
          className="min-h-64"
        >
          {loading ? (
            <PanelSkeleton />
          ) : dashboard.sent.length ? (
            dashboard.sent.map((request) => (
              <RequestCard key={request.id} request={request} type="sent" />
            ))
          ) : (
            <EmptyState
              icon={Send}
              title="Aucune demande envoyée"
              description="Recherchez une personne puis cliquez sur Demander."
              compact
            />
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Rencontres actives"
          icon={MapPinned}
          count={dashboard.activeSessions.length}
          className="min-h-64 md:col-span-2 xl:col-span-1"
        >
          {loading ? (
            <PanelSkeleton />
          ) : dashboard.activeSessions.length ? (
            dashboard.activeSessions.map((session) => (
              <SessionCard key={session.id} session={session} />
            ))
          ) : (
            <EmptyState
              icon={Users}
              title="Aucune rencontre active"
              description="Une session active vous permet d'ouvrir la carte en direct."
              compact
            />
          )}
        </DashboardPanel>
      </Reveal>

      <RequestBanner
        request={banner}
        onClose={() => setBanner(null)}
        onRespond={handleRespond}
        busy={banner ? responding[banner.id] : null}
      />
    </div>
  )
}
