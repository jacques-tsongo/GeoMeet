import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

const VARIANTS = {
  primary:
    'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:outline-brand-600 disabled:bg-brand-300',
  secondary:
    'bg-brand-50 text-brand-700 hover:bg-brand-100 focus-visible:outline-brand-600 disabled:text-brand-300',
  outline:
    'border border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-700 disabled:text-slate-300',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:text-slate-300',
  danger:
    'bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:outline-rose-600 disabled:bg-rose-300',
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
        'inline-flex select-none items-center justify-center rounded-xl font-semibold transition duration-150 ease-out',
        'disabled:cursor-not-allowed disabled:opacity-80',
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
      {!loading && IconRight ? <IconRight className="size-4" aria-hidden="true" /> : null}
    </Component>
  )
}
