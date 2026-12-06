import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { useAuth } from '../hooks/useAuth'

export function NotFoundPage() {
  const { isAuthenticated } = useAuth()
  const reduce = useReducedMotion()

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#f5f8f7] px-6 py-12">
      <div className="surface-topo absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)]" aria-hidden="true" />
      <div
        className="absolute -top-24 right-0 size-80 rounded-full bg-brand-200/50 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-24 left-0 size-80 rounded-full bg-sand-200/40 blur-3xl"
        aria-hidden="true"
      />

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-lg text-center"
      >
        <div className="flex justify-center">
          <Brand />
        </div>

        <div className="mt-10 flex justify-center">
          <span className="relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-float">
            <Compass className="size-8" aria-hidden="true" />
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-sand-400 text-[9px] font-black text-sand-600 ring-2 ring-[#f5f8f7]">
              ?
            </span>
          </span>
        </div>

        <p className="mt-6 font-display text-6xl font-black tracking-tight text-gradient">404</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink-950">
          Page introuvable
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Cette page n&apos;existe pas ou a été déplacée. Revenez à l&apos;accueil pour retrouver
          vos rencontres.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button as={Link} to="/" icon={ArrowLeft} size="lg">
            Retour à l&apos;accueil
          </Button>
          {isAuthenticated ? (
            <Button as={Link} to="/dashboard" variant="outline" icon={LayoutDashboard} size="lg">
              Tableau de bord
            </Button>
          ) : (
            <Button as={Link} to="/login" variant="outline" size="lg">
              Se connecter
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  )
}
