import { AnimatePresence, motion } from 'framer-motion'
import { BellRing, Check, X } from 'lucide-react'
import { Avatar } from '../common/Avatar'
import { Button } from '../common/Button'
import { displayName } from '../../lib/utils'

export function RequestBanner({ request, onClose, onRespond, busy }) {
  return (
    <AnimatePresence>
      {request ? (
        <motion.aside
          key={request.id}
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-4 bottom-4 z-[1200] mx-auto max-w-md overflow-hidden rounded-2xl border border-brand-200/70 bg-white shadow-float"
          role="alertdialog"
          aria-label="Nouvelle demande de rencontre"
        >
          <div className="relative flex items-center justify-between gap-3 overflow-hidden bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2.5 text-white">
            <div className="surface-grid-light absolute inset-0 opacity-20" aria-hidden="true" />
            <p className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
              <BellRing className="size-4" aria-hidden="true" />
              Nouvelle demande GeoMeet
            </p>
            <button
              type="button"
              onClick={onClose}
              className="relative rounded-lg p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
              aria-label="Fermer la demande"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-full ring-2 ring-brand-100">
                <Avatar user={request} size="md" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-950">
                  {displayName({
                    prenom: request.sender_prenom,
                    nom: request.sender_nom,
                  })}
                </p>
                <p className="text-xs leading-5 text-slate-500">
                  souhaite partager sa localisation avec vous
                </p>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                icon={Check}
                loading={busy === 'accepted'}
                disabled={Boolean(busy)}
                onClick={() => onRespond(request.id, 'accepted')}
                className="flex-1"
              >
                Accepter
              </Button>
              <Button
                size="sm"
                variant="outline"
                icon={X}
                loading={busy === 'rejected'}
                disabled={Boolean(busy)}
                onClick={() => onRespond(request.id, 'rejected')}
                className="flex-1"
              >
                Refuser
              </Button>
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}
