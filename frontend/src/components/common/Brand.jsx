import { Link } from 'react-router-dom'
import { Compass, MapPin } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Brand({ to = '/', light = false, className }) {
  const content = (
    <>
      <span
        className={cn(
          'relative flex size-9 items-center justify-center rounded-xl shadow-sm ring-1',
          light
            ? 'bg-white/12 text-white ring-white/25'
            : 'bg-gradient-to-br from-brand-500 to-brand-700 text-white ring-brand-700/20',
        )}
      >
        {light ? (
          <MapPin className="size-5" aria-hidden="true" />
        ) : (
          <Compass className="size-5" aria-hidden="true" strokeWidth={2.2} />
        )}
        {!light ? (
          <span className="absolute -right-0.5 -top-0.5 flex size-2.5 items-center justify-center rounded-full bg-sand-400 ring-2 ring-[#f5f8f7]">
            <span className="size-1 rounded-full bg-sand-600" />
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          'font-display text-lg font-extrabold tracking-tight',
          light ? 'text-white' : 'text-ink-950',
        )}
      >
        Geo<span className={light ? 'text-brand-200' : 'text-brand-600'}>Meet</span>
      </span>
    </>
  )

  if (!to) {
    return <div className={cn('flex items-center gap-2.5', className)}>{content}</div>
  }

  return (
    <Link
      to={to}
      className={cn(
        'group flex items-center gap-2.5 rounded-xl outline-none transition-opacity hover:opacity-90',
        className,
      )}
      aria-label="GeoMeet - accueil"
    >
      {content}
    </Link>
  )
}
