import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, LayoutDashboard } from 'lucide-react'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { useAuth } from '../hooks/useAuth'

export function NotFoundPage() {
  const { isAuthenticated } = useAuth()

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-50 px-6 py-12">
      <div className="surface-grid absolute inset-0 opacity-40" aria-hidden="true" />
      <div
        className="absolute -top-24 right-0 size-80 rounded-full bg-brand-200/50 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-lg text-center">
        <div className="flex justify-center">
          <Brand />
        </div>

        <div className="mt-10 flex justify-center">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-card">
            <Compass className="size-8" aria-hidden="true" />
          </span>
        </div>

        <p className="mt-6 text-6xl font-black tracking-tight text-slate-900">404</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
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
      </div>
    </div>
  )
}
