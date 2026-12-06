import { cn } from '../../lib/utils'

export function EmptyState({ icon: Icon, title, description, action, className, compact = false }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-center',
        compact ? 'gap-2 px-4 py-6' : 'gap-3 px-6 py-12',
        className,
      )}
    >
      {Icon ? (
        <span className="flex size-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200/70">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      ) : null}
      {title ? <p className="text-sm font-semibold text-ink-950">{title}</p> : null}
      {description ? (
        <p className="max-w-xs text-xs leading-5 text-slate-500">{description}</p>
      ) : null}
      {action}
    </div>
  )
}
