import { Link, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, LogIn, UserPlus } from 'lucide-react'
import { Brand } from '../common/Brand'
import { Button } from '../common/Button'
import { useAuth } from '../../hooks/useAuth'

export function PublicLayout() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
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
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="flex-1"
      >
        <Outlet />
      </motion.main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} GeoMeet — partage de localisation en temps réel.</p>
          <p>Votre position n&apos;est partagée que pendant une rencontre active.</p>
        </div>
      </footer>
    </div>
  )
}
