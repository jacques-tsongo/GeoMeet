import { Link, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, MapPinned, Radio, ShieldCheck, Users } from 'lucide-react'
import { Brand } from '../common/Brand'

const FEATURES = [
  { icon: Users, title: 'Rencontres à deux', text: 'Envoyez et acceptez des demandes en quelques clics.' },
  { icon: Radio, title: 'Position en direct', text: 'Les deux marqueurs se déplacent sans rechargement.' },
  { icon: ShieldCheck, title: 'Partage maîtrisé', text: 'La position est partagée uniquement pendant la session.' },
]

export function AuthLayout() {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-900 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="surface-grid absolute inset-0 opacity-30" aria-hidden="true" />
        <div
          className="absolute -right-24 top-16 size-72 rounded-full bg-brand-500/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-16 size-72 rounded-full bg-sand-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <Brand to="/" light />
          <h1 className="mt-12 max-w-md text-4xl font-extrabold leading-tight tracking-tight">
            Retrouvez-vous, où que vous soyez.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-brand-100">
            GeoMeet partage votre position uniquement le temps d&apos;une rencontre, avec une carte
            en temps réel, la distance et un itinéraire.
          </p>
        </div>

        <ul className="relative mt-10 space-y-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs leading-5 text-brand-100">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="relative flex items-center gap-2 text-xs text-brand-200">
          <MapPinned className="size-4" aria-hidden="true" />
          Données hébergées sur votre propre base MariaDB.
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-5 py-5 lg:px-8">
          <div className="lg:hidden">
            <Brand to="/" />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 transition hover:bg-white hover:text-slate-800"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Accueil
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-10 lg:px-10">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full max-w-md"
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  )
}
