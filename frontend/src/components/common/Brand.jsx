import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Brand({ to = '/', light = false, className }) {
  const content = (
    <>
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-xl shadow-sm',
          light ? 'bg-white/15 text-white ring-1 ring-white/25' : 'bg-brand-600 text-white',
        )}
      >
        <MapPin className="size-5" aria-hidden="true" />
      </span>
      <span
        className={cn(
          'text-lg font-extrabold tracking-tight',
          light ? 'text-white' : 'text-slate-900',
        )}
      >
        Geo<span className={light ? 'text-brand-100' : 'text-brand-600'}>Meet</span>
      </span>
    </>
  )

  if (!to) {
    return <div className={cn('flex items-center gap-2.5', className)}>{content}</div>
  }

  return (
    <Link
      to={to}
      className={cn('flex items-center gap-2.5 rounded-xl', className)}
      aria-label="GeoMeet - accueil"
    >
      {content}
    </Link>
  )
}
