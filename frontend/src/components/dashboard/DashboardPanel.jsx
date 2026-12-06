import { cn } from '../../lib/utils'

export function DashboardPanel({ title, icon: Icon, count, children, className }) {
  return (
    <section
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-soft transition-shadow hover:shadow-card',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
        <h2 className="flex items-center gap-2.5 text-sm font-bold text-ink-950">
          {Icon ? (
            <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700 ring-1 ring-inset ring-brand-100">
              <Icon className="size-4" aria-hidden="true" />
            </span>
          ) : null}
          {title}
        </h2>
        <span className="min-w-7 rounded-full bg-slate-100 px-2.5 py-0.5 text-center text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200/60">
          {count}
        </span>
      </header>
      <div className="thin-scrollbar flex-1 space-y-2 overflow-y-auto p-3">{children}</div>
    </section>
  )
}
