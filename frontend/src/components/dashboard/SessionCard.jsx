import { Link } from 'react-router-dom'
import { MapPinned } from 'lucide-react'
import { Avatar } from '../common/Avatar'
import { Button } from '../common/Button'
import { StateBadge } from '../common/StateBadge'
import { displayName, formatTime } from '../../lib/utils'

export function SessionCard({ session }) {
  const peer = session.peer || {}

  return (
    <article className="flex flex-wrap items-center gap-3 rounded-xl border border-brand-100 bg-brand-50/40 p-3 transition hover:border-brand-200 sm:flex-nowrap">
      <Avatar user={peer} size="sm" ring />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{displayName(peer)}</p>
        <p className="truncate text-xs text-slate-500">
          Depuis {formatTime(session.started_at) || 'quelques instants'}
        </p>
      </div>
      <div className="flex w-full items-center gap-2 sm:w-auto">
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
