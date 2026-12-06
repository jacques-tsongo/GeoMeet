import { cn } from '../../lib/utils'

export function Presence({ online, className, showLabel = true }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', className)}>
      <span
        className={cn(
          'relative flex size-2 rounded-full',
          online ? 'bg-emerald-500' : 'bg-slate-300',
        )}
      >
        {online ? (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        ) : null}
      </span>
      {showLabel ? (
        <span className={online ? 'text-emerald-600' : 'text-slate-500'}>
          {online ? 'En ligne' : 'Hors ligne'}
        </span>
      ) : null}
    </span>
  )
}
