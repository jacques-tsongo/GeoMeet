import { Loader2, MapPin } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Spinner({ className }) {
  return <Loader2 className={cn('size-5 animate-spin text-brand-600', className)} aria-hidden="true" />
}

export function FullPageLoader({ label = 'Chargement de GeoMeet...' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-slate-50 px-6">
      <div className="relative flex size-16 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-float">
        <MapPin className="size-8" aria-hidden="true" />
        <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-500/40" />
      </div>
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
        <Spinner className="size-4" />
        {label}
      </div>
    </div>
  )
}
