import { useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { ToastContext } from './toastContext'

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
}

const CHIPS = {
  success: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  error: 'bg-rose-50 text-rose-600 ring-rose-100',
  info: 'bg-brand-50 text-brand-600 ring-brand-100',
}

const ACCENTS = {
  success: 'bg-emerald-500',
  error: 'bg-rose-500',
  info: 'bg-brand-500',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())
  const counter = useRef(0)
  const reduce = useReducedMotion()

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback(
    (message, type = 'info') => {
      counter.current += 1
      const id = `toast-${counter.current}`
      setToasts((current) => [...current.slice(-3), { id, message, type }])
      const timer = setTimeout(() => dismiss(id), 4500)
      timers.current.set(id, timer)
      return id
    },
    [dismiss],
  )

  const value = useMemo(
    () => ({
      toast: push,
      success: (message) => push(message, 'success'),
      error: (message) => push(message, 'error'),
      info: (message) => push(message, 'info'),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[2000] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon = ICONS[toast.type] || Info
            return (
              <motion.div
                key={toast.id}
                layout
                initial={reduce ? false : { opacity: 0, y: -14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white/95 py-3 pl-4 pr-3 shadow-float backdrop-blur"
                role="status"
              >
                <span
                  className={`absolute inset-y-0 left-0 w-1 ${ACCENTS[toast.type] || ACCENTS.info}`}
                  aria-hidden="true"
                />
                <span
                  className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${CHIPS[toast.type] || CHIPS.info}`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <p className="flex-1 pt-1 text-sm font-medium leading-5 text-slate-800">
                  {toast.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Fermer la notification"
                >
                  <X className="size-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

