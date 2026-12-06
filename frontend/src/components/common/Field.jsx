import { forwardRef, useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '../../lib/utils'

export const Field = forwardRef(function Field(
  { label, name, type = 'text', error, hint, icon: Icon, className, required, ...props },
  ref,
) {
  const generatedId = useId()
  const inputId = props.id || `${name || 'field'}-${generatedId}`
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const resolvedType = isPassword && visible ? 'text' : type

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={inputId} className="text-[13px] font-semibold text-slate-700">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </label>
      ) : null}

      <div className="group relative">
        {Icon ? (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-brand-500"
            aria-hidden="true"
          />
        ) : null}

        <input
          ref={ref}
          id={inputId}
          name={name}
          type={resolvedType}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? `${inputId}-help` : undefined}
          className={cn(
            'h-11 w-full rounded-xl border bg-white text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400',
            'hover:border-slate-300 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
            Icon ? 'pl-10' : 'pl-3.5',
            isPassword ? 'pr-11' : 'pr-3.5',
            error ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200',
          )}
          {...props}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={`${inputId}-help`} className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-help`} className="text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
