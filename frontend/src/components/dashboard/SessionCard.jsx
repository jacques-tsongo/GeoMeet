import { Link } from 'react-router-dom'
import { MapPinned } from 'lucide-react'
import { Avatar } from '../common/Avatar'
import { Button } from '../common/Button'
import { StateBadge } from '../common/StateBadge'
import { displayName, formatTime } from '../../lib/utils'

export function SessionCard({ session }) {
  const peer = session.peer || {}

  return (
    <article className="group relative flex flex-wrap items-center gap-3 overflow-hidden rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50/70 to-white p-3 transition hover:border-brand-200 hover:shadow-sm sm:flex-nowrap">
      <span
        className="pointer-events-none absolute -right-6 -top-6 size-16 rounded-full bg-brand-200/30 blur-xl"
        aria-hidden="true"
      />
      <div className="relative">
        <Avatar user={peer} size="sm" ring />
        <span className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white" />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-950">{displayName(peer)}</p>
        <p className="truncate text-xs text-slate-500">
          Depuis {formatTime(session.started_at) || 'quelques instants'}
        </p>
      </div>
      <div className="relative flex w-full items-center gap-2 sm:w-auto">
        <StateBadge state="ACTIVE" />
        <Button
          as={Link}
          to={`/meeting/${session.id}`}
          size="sm"
          icon={MapPinned}
          className="flex-1 sm:flex-none"
        >
          Ouvrir
        </Button>
      </div>
    </article>
  )
}
