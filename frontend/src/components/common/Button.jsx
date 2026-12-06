import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

const VARIANTS = {
  primary:
    'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-sm shadow-brand-900/10 hover:from-brand-600 hover:to-brand-700 focus-visible:outline-brand-600 disabled:from-brand-300 disabled:to-brand-300 disabled:shadow-none',
  secondary:
    'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100 hover:bg-brand-100 focus-visible:outline-brand-600 disabled:text-brand-300',
  outline:
    'border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700 disabled:text-slate-300 disabled:shadow-none',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:text-slate-300',
  danger:
    'bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-900/10 hover:from-rose-600 hover:to-rose-700 focus-visible:outline-rose-600 disabled:from-rose-300 disabled:to-rose-300 disabled:shadow-none',
}

const SIZES = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  disabled,
  type,
  ...props
}) {
  return (
    <Component
      type={Component === 'button' ? type || 'button' : type}
      className={cn(
        'press group/btn inline-flex select-none items-center justify-center rounded-xl font-semibold outline-none transition duration-150 ease-out active:scale-[0.98]',
        'disabled:cursor-not-allowed disabled:opacity-80 disabled:active:scale-100',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className,
      )}
      disabled={Component === 'button' ? disabled || loading : undefined}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
      {!loading && Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
      {children}
      {!loading && IconRight ? (
        <IconRight
          className="size-4 transition-transform duration-150 group-hover/btn:translate-x-0.5"
          aria-hidden="true"
        />
      ) : null}
    </Component>
  )
}
