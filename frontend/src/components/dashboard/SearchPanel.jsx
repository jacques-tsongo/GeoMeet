import { Check, Search, SearchX, Send, Sparkles } from 'lucide-react'
import { Avatar } from '../common/Avatar'
import { Button } from '../common/Button'
import { EmptyState } from '../common/EmptyState'
import { Presence } from '../common/Presence'
import { Spinner } from '../common/Spinner'
import { displayName } from '../../lib/utils'

export function SearchPanel({
  query,
  onQueryChange,
  onSubmit,
  searching,
  results,
  hasSearched,
  onSend,
  sendingId,
  sentIds,
}) {
  const canSearch = query.trim().length >= 2

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft sm:p-6">
      <div
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand-100/40 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Trouver quelqu&apos;un
          </span>
          <h2 className="mt-1.5 font-display text-lg font-extrabold tracking-tight text-ink-950">
            Rechercher une personne
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Par nom, prénom ou email (2 caractères minimum), puis envoyez une demande.
          </p>
        </div>
      </div>

      <form className="relative mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={onSubmit}>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Ex : patrick, alice@exemple.com..."
            aria-label="Rechercher un utilisateur"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <Button type="submit" icon={Search} loading={searching} disabled={!canSearch}>
          Rechercher
        </Button>
      </form>

      <div className="relative mt-4">
        {searching ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-sm text-slate-500">
            <Spinner className="size-4" />
            Recherche en cours...
          </div>
        ) : hasSearched ? (
          results.length ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {results.map((user) => {
                const alreadySent = sentIds.has(user.id)
                return (
                  <article
                    key={user.id}
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 transition hover:-translate-y-0.5 hover:border-brand-200/70 hover:bg-brand-50/30 hover:shadow-sm"
                  >
                    <span className="rounded-full ring-2 ring-slate-100 transition group-hover:ring-brand-100">
                      <Avatar user={user} size="sm" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-950">
                        {displayName(user)}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <Presence online={Boolean(user.online)} className="mt-0.5" />
                    </div>
                    {alreadySent ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                        <Check className="size-3.5" aria-hidden="true" />
                        Envoyée
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        icon={Send}
                        loading={sendingId === user.id}
                        disabled={Boolean(sendingId)}
                        onClick={() => onSend(user)}
                      >
                        Demander
                      </Button>
                    )}
                  </article>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={SearchX}
              title="Aucun utilisateur trouvé"
              description="Essayez un autre nom, prénom ou email."
              compact
            />
          )
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-sm text-slate-500">
            <Search className="size-4 text-slate-400" aria-hidden="true" />
            Saisissez au moins 2 caractères pour lancer la recherche.
          </div>
        )}
      </div>
    </section>
  )
}
