import { cn } from '../../lib/utils'

const STATES = {
  PENDING: { label: 'En attente', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
  ACCEPTED: { label: 'Acceptée', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  REJECTED: { label: 'Refusée', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
  ACTIVE: { label: 'Active', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  ENDED: { label: 'Terminée', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
}

export function StateBadge({ state, className }) {
  const meta = STATES[state] || {
    label: state || 'Inconnu',
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset',
        meta.className,
        className,
      )}
    >
      {meta.label}
    </span>
  )
}
