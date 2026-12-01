import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, LogOut, Users } from 'lucide-react'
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

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Brand to="/dashboard" />
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition sm:inline-flex ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Tableau de bord
            </NavLink>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 sm:inline-flex">
              <Users className="size-3.5" aria-hidden="true" />
              {onlineIds.length} en ligne
            </span>

            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3">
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
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, ease: 'easeOut' }}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        <Outlet />
      </motion.main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 text-xs text-slate-500 sm:px-6">
          <p>© {new Date().getFullYear()} GeoMeet</p>
          <p>Partage temporaire et sécurisé</p>
        </div>
      </footer>
    </div>
  )
}
