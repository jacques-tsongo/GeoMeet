import { Check, X } from 'lucide-react'
import { Avatar } from '../common/Avatar'
import { Button } from '../common/Button'
import { StateBadge } from '../common/StateBadge'
import { displayName, formatTime } from '../../lib/utils'

export function RequestCard({ request, type, onRespond, busy = false }) {
  const canAct = type === 'received' && request.state === 'PENDING'
  const peer = request.peer || {}

  return (
    <article className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 transition hover:border-slate-200 hover:bg-slate-50/60 sm:flex-nowrap">
      <Avatar user={peer} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{displayName(peer)}</p>
        <p className="truncate text-xs text-slate-500">
          {type === 'received' ? 'Souhaite vous rencontrer' : 'Demande envoyée'}
          {request.created_at ? ` · ${formatTime(request.created_at)}` : ''}
        </p>
      </div>

      {canAct ? (
        <div className="flex w-full gap-2 sm:w-auto">
          <Button
            size="sm"
            icon={Check}
            loading={busy === 'accepted'}
            disabled={Boolean(busy)}
            onClick={() => onRespond(request.id, 'accepted')}
            className="flex-1 sm:flex-none"
          >
            Accepter
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={X}
            loading={busy === 'rejected'}
            disabled={Boolean(busy)}
            onClick={() => onRespond(request.id, 'rejected')}
            className="flex-1 sm:flex-none"
          >
            Refuser
          </Button>
        </div>
      ) : (
        <StateBadge state={request.state} />
      )}
    </article>
  )
}
