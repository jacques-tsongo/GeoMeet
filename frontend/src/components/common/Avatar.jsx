import { useState } from 'react'
import { cn, getInitials } from '../../lib/utils'

const SIZES = {
  xs: 'size-8 text-[11px]',
  sm: 'size-10 text-xs',
  md: 'size-12 text-sm',
  lg: 'size-16 text-base',
  xl: 'size-20 text-lg',
}

export function Avatar({ user, size = 'md', className, ring = false }) {
  const [failed, setFailed] = useState(false)
  const photo = user?.photo && !failed ? user.photo : null

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-100 to-brand-300 font-bold uppercase text-brand-800',
        SIZES[size] || SIZES.md,
        ring && 'ring-4 ring-white shadow-sm',
        className,
      )}
    >
      {photo ? (
        <img
          src={photo}
          alt={`Photo de ${user?.prenom || ''} ${user?.nom || ''}`.trim()}
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(user)}</span>
      )}
    </span>
  )
}
