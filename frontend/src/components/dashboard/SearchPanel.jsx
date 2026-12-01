import { Check, Search, SearchX, Send } from 'lucide-react'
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
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
            Rechercher une personne
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Par nom, prénom ou email (2 caractères minimum), puis envoyez une demande.
          </p>
        </div>
      </div>

      <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={onSubmit}>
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

      <div className="mt-4">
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
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 transition hover:border-slate-200 hover:bg-slate-50/60"
                  >
                    <Avatar user={user} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {displayName(user)}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <Presence online={Boolean(user.online)} className="mt-0.5" />
                    </div>
                    {alreadySent ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700">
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
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-500">
            Saisissez au moins 2 caractères pour lancer la recherche.
          </div>
        )}
      </div>
    </section>
  )
}
