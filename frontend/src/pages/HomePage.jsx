import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { useAuth } from '../hooks/useAuth'

const FEATURES = [
  {
    icon: Radio,
    title: 'Temps réel',
    text: 'Les positions des deux participants sont relayées par Socket.IO sans actualiser la page.',
  },
  {
    icon: Users,
    title: 'Rencontres à deux',
    text: 'Demande, acceptation, session active : le parcours GeoMeet existant est conservé.',
  },
  {
    icon: ShieldCheck,
    title: 'Partage limité',
    text: 'Chaque participant peut terminer la session à tout moment. Rien n’est partagé en continu.',
  },
]

const STEPS = [
  {
    icon: UserPlus,
    title: 'Créez votre profil',
    text: 'Inscription rapide avec nom, email et téléphone.',
  },
  {
    icon: Users,
    title: 'Envoyez une demande',
    text: 'Recherchez une personne et proposez-lui une rencontre.',
  },
  {
    icon: LocateFixed,
    title: 'Suivez la position',
    text: 'Après acceptation, la carte affiche les deux marqueurs en direct.',
  },
]

export function HomePage() {
  const { isAuthenticated } = useAuth()
  const primaryTarget = isAuthenticated ? '/dashboard' : '/register'
  const primaryLabel = isAuthenticated ? 'Ouvrir mon tableau de bord' : 'Créer mon compte'

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="surface-grid absolute inset-0 opacity-40" aria-hidden="true" />
        <div
          className="absolute -right-20 -top-32 size-96 rounded-full bg-brand-200/50 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 left-1/4 size-96 rounded-full bg-sand-200/40 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100">
              <span className="relative flex size-2 rounded-full bg-emerald-500">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              </span>
              Partage de localisation en direct
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
              Retrouvez quelqu&apos;un,
              <span className="block text-brand-600">où qu&apos;il soit.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
              GeoMeet partage votre position uniquement pendant une rencontre, en temps réel, et
              vous guide jusqu&apos;à l&apos;autre personne avec la distance et un itinéraire.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button as={Link} to={primaryTarget} size="lg" iconRight={ArrowRight}>
                {primaryLabel}
              </Button>
              {!isAuthenticated ? (
                <Button as={Link} to="/login" variant="outline" size="lg">
                  J&apos;ai déjà un compte
                </Button>
              ) : null}
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              {['Carte OpenStreetMap', 'Distance et itinéraire', 'Aucune position codée en dur'].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-brand-500" aria-hidden="true" />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: 'easeOut', delay: 0.1 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="overflow-hidden rounded-3xl border border-white/70 bg-white/80 p-3 shadow-float backdrop-blur">
              <div className="relative h-80 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#dff1ea,#eef5f2_45%,#e6eef7)]">
                <div className="absolute inset-0 opacity-70" aria-hidden="true">
                  <svg viewBox="0 0 400 320" className="size-full" role="presentation">
                    <path
                      d="M20 60 L120 90 L180 40 L280 80 L380 50"
                      fill="none"
                      stroke="#b9d8ce"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M40 280 L110 210 L210 240 L300 170 L370 200"
                      fill="none"
                      stroke="#c7d8e7"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M80 20 L100 300 M220 10 L240 310 M330 30 L350 290"
                      fill="none"
                      stroke="#d8e7e0"
                      strokeWidth="6"
                    />
                    <path
                      d="M60 230 C130 200 180 160 250 140"
                      fill="none"
                      stroke="#1f8a70"
                      strokeWidth="4"
                      strokeDasharray="8 8"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="absolute left-[22%] top-[62%]">
                  <span className="block size-14 rounded-full border-[3px] border-brand-600 bg-brand-100 shadow-lg" />
                  <span className="mt-1 block rounded-full bg-white px-2 py-0.5 text-center text-[10px] font-bold text-brand-700 shadow">
                    Vous
                  </span>
                </div>
                <div className="absolute right-[18%] top-[32%]">
                  <span className="block size-14 rounded-full border-[3px] border-rose-500 bg-rose-100 shadow-lg" />
                  <span className="mt-1 block rounded-full bg-white px-2 py-0.5 text-center text-[10px] font-bold text-rose-600 shadow">
                    Partenaire
                  </span>
                </div>

                <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow">
                  <Navigation className="size-3.5 text-brand-600" aria-hidden="true" />
                  Session active
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-2 pt-3">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Distance
                  </p>
                  <p className="text-sm font-bold text-slate-800">Mise à jour en direct</p>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Position
                  </p>
                  <p className="text-sm font-bold text-slate-800">Via GPS du navigateur</p>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-card sm:flex">
              <MapPin className="size-4 text-brand-600" aria-hidden="true" />
              Deux marqueurs indépendants
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold text-slate-900">{title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Comment ça marche ?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Trois étapes suffisent pour organiser une rencontre.
              </p>
            </div>
            <Button as={Link} to={primaryTarget} variant="secondary" size="sm" iconRight={ArrowRight}>
              Commencer
            </Button>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <article key={title} className="relative rounded-2xl bg-slate-50 p-5">
                <span className="absolute right-4 top-4 text-3xl font-black text-slate-200">
                  {index + 1}
                </span>
                <span className="flex size-10 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand-900 px-6 py-10 text-white sm:px-10">
          <div
            className="absolute -right-16 -top-16 size-64 rounded-full bg-brand-500/30 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Prêt à organiser votre prochaine rencontre ?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-brand-100">
                Créez votre compte, recherchez votre contact et laissez GeoMeet afficher les
                positions en direct.
              </p>
            </div>
            <Button
              as={Link}
              to={primaryTarget}
              size="lg"
              className="bg-white text-brand-800 hover:bg-brand-50"
              iconRight={ArrowRight}
            >
              {primaryLabel}
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
