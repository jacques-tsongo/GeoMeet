import { cn } from '../../lib/utils'

export function DashboardPanel({ title, icon: Icon, count, children, className }) {
  return (
    <section
      className={cn(
        'flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm',
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
          {Icon ? (
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Icon className="size-4" aria-hidden="true" />
            </span>
          ) : null}
          {title}
        </h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          {count}
        </span>
      </header>
      <div className="thin-scrollbar flex-1 space-y-2 overflow-y-auto p-3">{children}</div>
    </section>
  )
}
