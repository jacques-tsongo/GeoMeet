import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { LayoutDashboard, LogOut, Radio, ShieldCheck } from 'lucide-react'
import { Avatar } from '../common/Avatar'
import { Brand } from '../common/Brand'
import { Button } from '../common/Button'
import { useAuth } from '../../hooks/useAuth'
import { useSocket } from '../../hooks/useSocket'
import { displayName } from '../../lib/utils'

export function AppLayout() {
  const { user, logout } = useAuth()
  const { onlineIds } = useSocket()
  const navigate = useNavigate()
  const location = useLocation()
  const reduce = useReducedMotion()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f5f8f7]">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(61,171,142,0.12),transparent_70%)]"
        aria-hidden="true"
      />

      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-6">
            <Brand to="/dashboard" />
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `group relative inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 -z-10 rounded-xl bg-brand-50 ring-1 ring-inset ring-brand-100"
                      transition={
                        reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }
                      }
                    />
                  ) : null}
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Tableau de bord</span>
                </>
              )}
            </NavLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70 sm:inline-flex">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              {onlineIds.length} en ligne
            </span>

            <div className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white py-1 pl-1 pr-3 shadow-sm">
              <Avatar user={user} size="xs" />
              <span className="hidden max-w-36 truncate text-sm font-semibold text-slate-700 sm:block">
                {displayName(user)}
              </span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              icon={LogOut}
              onClick={handleLogout}
              aria-label="Se déconnecter"
            >
              <span className="hidden md:inline">Déconnexion</span>
            </Button>
          </div>
        </div>
      </header>

      <motion.main
        key={location.pathname}
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        <Outlet />
      </motion.main>

      <footer className="mt-auto border-t border-slate-200/70 bg-white/60 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5 text-brand-500" aria-hidden="true" />
            © {new Date().getFullYear()} GeoMeet — partage temporaire et sécurisé
          </p>
          <p className="flex items-center gap-1.5">
            <Radio className="size-3.5 text-brand-500" aria-hidden="true" />
            Positions transmises uniquement pendant une rencontre active
          </p>
        </div>
      </footer>
    </div>
  )
}
