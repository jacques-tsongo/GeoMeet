import { Loader2, MapPin } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Spinner({ className }) {
  return <Loader2 className={cn('size-5 animate-spin text-brand-600', className)} aria-hidden="true" />
}

export function FullPageLoader({ label = 'Chargement de GeoMeet...' }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-5 overflow-hidden bg-[#f5f8f7] px-6">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_40%,rgba(61,171,142,0.14),transparent_70%)]"
        aria-hidden="true"
      />
      <div className="relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-float">
        <MapPin className="size-8" aria-hidden="true" />
        <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-400/40" />
      </div>
      <div className="relative flex items-center gap-2 text-sm font-medium text-slate-500">
        <Spinner className="size-4" />
        {label}
      </div>
    </div>
  )
}
