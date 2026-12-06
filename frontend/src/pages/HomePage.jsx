import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Globe2,
  LocateFixed,
  Lock,
  MapPin,
  Navigation,
  Radio,
  Route,
  ShieldCheck,
  Sparkles,
  Timer,
  UserPlus,
  Users,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { Reveal } from '../components/common/Reveal'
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

const TRUST = [
  { icon: Radio, label: 'Temps réel' },
  { icon: ShieldCheck, label: 'Partage limité' },
  { icon: Route, label: 'Distance & itinéraire' },
  { icon: Globe2, label: 'OpenStreetMap' },
]

const PRIVACY = [
  {
    icon: Lock,
    title: 'Un partage à durée maîtrisée',
    text: 'La position n’est transmise qu’entre deux participants, uniquement pendant une session active.',
  },
  {
    icon: Timer,
    title: 'Arrêt immédiat',
    text: 'Terminez la rencontre en un clic : le partage s’arrête instantanément pour les deux.',
  },
  {
    icon: MapPin,
    title: 'Aucune donnée simulée',
    text: 'Les marqueurs utilisent votre GPS réel, jamais des coordonnées codées en dur.',
  },
]

const EASE = [0.22, 1, 0.36, 1]

export function HomePage() {
  const { isAuthenticated } = useAuth()
  const reduce = useReducedMotion()
  const primaryTarget = isAuthenticated ? '/dashboard' : '/register'
  const primaryLabel = isAuthenticated ? 'Ouvrir mon tableau de bord' : 'Créer mon compte'

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_15%_0%,rgba(61,171,142,0.14),transparent_60%),radial-gradient(50%_50%_at_90%_10%,rgba(245,159,0,0.08),transparent_55%)]"
          aria-hidden="true"
        />
        <div className="surface-topo absolute inset-0 opacity-60 [mask-image:radial-gradient(70%_60%_at_50%_0%,black,transparent)]" aria-hidden="true" />

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Partage de localisation en direct
            </span>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink-950 sm:text-5xl lg:text-[3.4rem]">
              Retrouvez quelqu&apos;un,
              <span className="mt-1 block text-gradient">où qu&apos;il soit.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600">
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
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: EASE, delay: 0.12 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/80 p-3 shadow-float backdrop-blur">
              <div className="relative h-80 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#dff1ea,#eef5f2_45%,#e6eef7)]">
                <div className="surface-topo absolute inset-0 opacity-60" aria-hidden="true" />
                <div className="absolute inset-0 opacity-80" aria-hidden="true">
                  <svg viewBox="0 0 400 320" className="size-full" role="presentation">
                    <path
                      d="M20 60 L120 90 L180 40 L280 80 L380 50"
                      fill="none"
                      stroke="#c3ded5"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M40 280 L110 210 L210 240 L300 170 L370 200"
                      fill="none"
                      stroke="#cddcea"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M80 20 L100 300 M220 10 L240 310 M330 30 L350 290"
                      fill="none"
                      stroke="#dbe8e2"
                      strokeWidth="6"
                    />
                    <path
                      d="M60 230 C130 200 180 160 250 140"
                      fill="none"
                      stroke="#1f8a70"
                      strokeWidth="4"
                      strokeDasharray="2 10"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="absolute left-[22%] top-[62%]">
                  <span className="relative flex size-14 items-center justify-center rounded-full border-[3px] border-brand-600 bg-brand-100 font-display text-sm font-bold text-brand-800 shadow-lg">
                    <span className="absolute inset-0 animate-ping rounded-full bg-brand-400/30" />
                    Vous
                  </span>
                </div>
                <div className="absolute right-[18%] top-[30%]">
                  <span className="relative flex size-14 items-center justify-center rounded-full border-[3px] border-rose-500 bg-rose-100 font-display text-sm font-bold text-rose-600 shadow-lg">
                    <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/25" />
                    Ami
                  </span>
                </div>

                <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
                  <Navigation className="size-3.5 text-brand-600" aria-hidden="true" />
                  Session active
                </div>
                <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
                  <Route className="size-3.5" aria-hidden="true" />
                  820 m · 11 min
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-2 pt-3">
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                    <Compass className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Distance
                    </p>
                    <p className="text-xs font-bold text-slate-800">Mise à jour live</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                    <MapPin className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Position
                    </p>
                    <p className="text-xs font-bold text-slate-800">GPS du navigateur</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-card sm:flex">
              <MapPin className="size-4 text-brand-600" aria-hidden="true" />
              Deux marqueurs indépendants
            </div>
            <div className="absolute -right-3 top-6 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-card sm:flex">
              <Radio className="size-4 text-emerald-500" aria-hidden="true" />
              Socket.IO
            </div>
          </motion.div>
        </div>

        {/* Trust strip */}
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6">
          <Reveal className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-200/60 sm:grid-cols-4">
            {TRUST.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center justify-center gap-2 bg-white/80 px-4 py-4 text-sm font-semibold text-slate-600 backdrop-blur"
              >
                <Icon className="size-4 text-brand-600" aria-hidden="true" />
                {label}
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 ring-1 ring-inset ring-brand-100">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Fonctionnalités
          </span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
            Tout ce qu&apos;il faut pour se retrouver
          </h2>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Une expérience pensée pour la précision et la simplicité, sans compromis sur la
            confidentialité.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, index) => (
            <Reveal
              key={title}
              delay={index * 0.08}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card"
            >
              <div
                className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-brand-100/50 blur-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                aria-hidden="true"
              />
              <span className="relative flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700 ring-1 ring-inset ring-brand-100">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="relative mt-5 font-display text-lg font-bold text-ink-950">{title}</h3>
              <p className="relative mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-slate-200/70 bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <Reveal className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                En 3 étapes
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink-950">
                Comment ça marche ?
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Trois étapes suffisent pour organiser une rencontre.
              </p>
            </div>
            <Button as={Link} to={primaryTarget} variant="secondary" size="sm" iconRight={ArrowRight}>
              Commencer
            </Button>
          </Reveal>

          <div className="relative mt-10 grid gap-4 sm:grid-cols-3">
            <div
              className="pointer-events-none absolute left-0 right-0 top-9 hidden h-px bg-gradient-to-r from-transparent via-brand-200 to-transparent sm:block"
              aria-hidden="true"
            />
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <Reveal
                key={title}
                delay={index * 0.08}
                className="relative rounded-2xl bg-slate-50/80 p-6 ring-1 ring-inset ring-slate-200/60"
              >
                <span className="absolute right-5 top-4 font-display text-4xl font-black text-slate-200">
                  0{index + 1}
                </span>
                <span className="relative flex size-11 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/60">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="relative mt-5 font-display text-base font-bold text-ink-950">
                  {title}
                </h3>
                <p className="relative mt-1.5 text-sm leading-6 text-slate-600">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section id="securite" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 shadow-sm ring-1 ring-brand-100">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Confidentialité
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink-950 sm:text-4xl">
              Votre position vous appartient
            </h2>
            <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
              GeoMeet est conçu autour d&apos;un principe simple : ne partager que le strict
              nécessaire, le temps strictement nécessaire.
            </p>

            <ul className="mt-8 space-y-4">
              {PRIVACY.map(({ icon: Icon, title, text }) => (
                <li
                  key={title}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-soft"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink-950">{title}</p>
                    <p className="mt-0.5 text-sm leading-6 text-slate-600">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal
            delay={0.1}
            className="relative overflow-hidden rounded-[1.75rem] border border-white/60 bg-brand-950 p-5 shadow-float"
          >
            <div className="aurora animate-aurora absolute inset-0 opacity-70" aria-hidden="true" />
            <div className="surface-grid-light absolute inset-0 opacity-15" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-inset ring-white/15 backdrop-blur">
                  <Lock className="size-3.5" aria-hidden="true" />
                  Session chiffrée
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-inset ring-emerald-300/20">
                  <Radio className="size-3.5" aria-hidden="true" />
                  En direct
                </span>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 ring-1 ring-inset ring-white/5 backdrop-blur">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-brand-100 ring-1 ring-white/15">
                    <Users className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">2 participants</p>
                    <p className="text-xs text-brand-100/70">Partage strictement entre vous deux</p>
                  </div>
                  <CheckCircle2 className="size-5 text-emerald-300" aria-hidden="true" />
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 ring-1 ring-inset ring-white/5 backdrop-blur">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-brand-100 ring-1 ring-white/15">
                    <Timer className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">Durée contrôlée</p>
                    <p className="text-xs text-brand-100/70">Arrêt immédiat à la fin de session</p>
                  </div>
                  <CheckCircle2 className="size-5 text-emerald-300" aria-hidden="true" />
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 ring-1 ring-inset ring-white/5 backdrop-blur">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-brand-100 ring-1 ring-white/15">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">Aucun historique de position</p>
                    <p className="text-xs text-brand-100/70">Rien n’est conservé en continu</p>
                  </div>
                  <CheckCircle2 className="size-5 text-emerald-300" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2.5 text-xs text-brand-100/80 ring-1 ring-inset ring-white/10">
                <GpsIcon />
                GPS réel du navigateur — jamais de position simulée.
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-brand-900 px-6 py-12 text-white shadow-float sm:px-12">
          <div className="aurora absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="surface-grid-light absolute inset-0 opacity-10" aria-hidden="true" />
          <div
            className="absolute -right-16 -top-16 size-64 rounded-full bg-brand-500/30 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="max-w-xl font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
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
              className="bg-white text-brand-800 shadow-lg hover:bg-brand-50"
              iconRight={ArrowRight}
            >
              {primaryLabel}
            </Button>
          </div>
        </Reveal>
      </section>
    </div>
  )
}

function GpsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0 text-emerald-300"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  )
}
