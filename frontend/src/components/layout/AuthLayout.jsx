import { Link, Outlet, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, MapPinned, Radio, ShieldCheck, Users } from 'lucide-react'
import { Brand } from '../common/Brand'

const FEATURES = [
  {
    icon: Users,
    title: 'Rencontres à deux',
    text: 'Envoyez et acceptez des demandes en quelques clics.',
  },
  {
    icon: Radio,
    title: 'Position en direct',
    text: 'Les deux marqueurs se déplacent sans rechargement.',
  },
  {
    icon: ShieldCheck,
    title: 'Partage maîtrisé',
    text: 'La position est partagée uniquement pendant la session.',
  },
]

const EASE = [0.22, 1, 0.36, 1]

export function AuthLayout() {
  const location = useLocation()
  const reduce = useReducedMotion()

  return (
    <div className="min-h-screen bg-[#f5f8f7] lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="aurora animate-aurora absolute inset-0 opacity-80" aria-hidden="true" />
        <div className="surface-grid-light absolute inset-0 opacity-20" aria-hidden="true" />
        <div
          className="absolute -right-24 top-16 size-72 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-16 size-72 rounded-full bg-sand-400/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <Brand to="/" light />
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mt-12 max-w-md font-display text-4xl font-extrabold leading-[1.1] tracking-tight"
          >
            Retrouvez-vous, <span className="text-gradient-light">où que vous soyez.</span>
          </motion.h1>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE, delay: 0.08 }}
            className="mt-4 max-w-md text-sm leading-6 text-brand-100/90"
          >
            GeoMeet partage votre position uniquement le temps d&apos;une rencontre, avec une carte
            en temps réel, la distance et un itinéraire.
          </motion.p>
        </div>

        <ul className="relative mt-10 space-y-3">
          {FEATURES.map(({ icon: Icon, title, text }, index) => (
            <motion.li
              key={title}
              initial={reduce ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: EASE, delay: 0.16 + index * 0.08 }}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 ring-1 ring-inset ring-white/5 backdrop-blur-sm"
            >
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-100 ring-1 ring-white/15">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs leading-5 text-brand-100/80">{text}</p>
              </div>
            </motion.li>
          ))}
        </ul>

        <div className="relative flex items-center gap-2 text-xs text-brand-200/80">
          <MapPinned className="size-4" aria-hidden="true" />
          Données hébergées sur votre propre base MariaDB.
        </div>
      </aside>

      <main className="relative flex min-h-screen flex-col">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_70%_0%,rgba(61,171,142,0.1),transparent_70%)]"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between px-5 py-5 lg:px-8">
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

        <div className="relative flex flex-1 items-center justify-center px-5 pb-10 lg:px-10">
          <motion.div
            key={location.pathname}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: EASE }}
            className="w-full max-w-md"
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  )
}
