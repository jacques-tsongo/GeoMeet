import { Link, Outlet, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, LayoutDashboard, LogIn, MapPin, ShieldCheck, UserPlus } from 'lucide-react'
import { Brand } from '../common/Brand'
import { Button } from '../common/Button'
import { useAuth } from '../../hooks/useAuth'

export function PublicLayout() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const reduce = useReducedMotion()

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f8f7]">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <nav className="hidden items-center gap-1 md:flex">
            <a
              href="#features"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100/70 hover:text-slate-900"
            >
              Fonctionnalités
            </a>
            <a
              href="#how"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100/70 hover:text-slate-900"
            >
              Comment ça marche
            </a>
            <a
              href="#securite"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100/70 hover:text-slate-900"
            >
              Confidentialité
            </a>
          </nav>
          <nav className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button as={Link} to="/dashboard" icon={LayoutDashboard} size="sm">
                Tableau de bord
              </Button>
            ) : (
              <>
                <Button as={Link} to="/login" variant="ghost" size="sm" icon={LogIn}>
                  <span className="hidden sm:inline">Se connecter</span>
                </Button>
                <Button as={Link} to="/register" size="sm" icon={UserPlus}>
                  <span className="hidden sm:inline">Créer un compte</span>
                  <span className="sm:hidden">S&apos;inscrire</span>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <motion.main
        key={location.pathname}
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="flex-1"
      >
        <Outlet />
      </motion.main>

      <footer className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <Brand />
              <p className="mt-4 max-w-xs text-sm leading-6 text-slate-500">
                La plateforme de géolocalisation qui rapproche les personnes, en temps réel et en
                toute confiance.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                </span>
                Positions en direct via Socket.IO
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Plateforme
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                <li>
                  <Link to="/" className="transition hover:text-brand-700">
                    Accueil
                  </Link>
                </li>
                <li>
                  <a href="#features" className="transition hover:text-brand-700">
                    Fonctionnalités
                  </a>
                </li>
                <li>
                  <a href="#how" className="transition hover:text-brand-700">
                    Comment ça marche
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Compte</p>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                <li>
                  <Link to="/login" className="inline-flex items-center gap-1.5 transition hover:text-brand-700">
                    Se connecter <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="transition hover:text-brand-700">
                    Créer un compte
                  </Link>
                </li>
                <li className="flex items-start gap-1.5 text-slate-500">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-500" aria-hidden="true" />
                  Position partagée seulement pendant une session.
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} GeoMeet — partage de localisation en temps réel.</p>
            <p className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-brand-500" aria-hidden="true" />
              Conçu pour des rencontres en toute sérénité.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
