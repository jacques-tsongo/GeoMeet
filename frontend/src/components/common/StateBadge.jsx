import { cn } from '../../lib/utils'

const STATES = {
  PENDING: { label: 'En attente', dot: 'bg-amber-500', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  ACCEPTED: { label: 'Acceptée', dot: 'bg-emerald-500', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  REJECTED: { label: 'Refusée', dot: 'bg-rose-500', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
  ACTIVE: { label: 'Active', dot: 'bg-emerald-500', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  ENDED: { label: 'Terminée', dot: 'bg-slate-400', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
}

export function StateBadge({ state, className }) {
  const meta = STATES[state] || {
    label: state || 'Inconnu',
    dot: 'bg-slate-400',
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset',
        meta.className,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  )
}
