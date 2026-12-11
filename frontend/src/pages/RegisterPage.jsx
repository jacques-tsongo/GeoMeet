import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Image, Lock, Mail, Phone, User, UserPlus } from 'lucide-react'
import { Button } from '../components/common/Button'
import { Field } from '../components/common/Field'
import { useAuth } from '../hooks/useAuth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const INITIAL_VALUES = {
  nom: '',
  prenom: '',
  email: '',
  telephone: '',
  photo: '',
  password: '',
  confirmPassword: '',
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setServerError('')
  }

  const validate = () => {
    const next = {}
    if (!values.nom.trim()) next.nom = 'Le nom est requis.'
    if (!values.prenom.trim()) next.prenom = 'Le prénom est requis.'
    if (!values.email.trim()) next.email = 'L’email est requis.'
    else if (!EMAIL_PATTERN.test(values.email.trim())) next.email = 'Format d’email invalide.'
    if (!values.telephone.trim()) next.telephone = 'Le téléphone est requis.'
    else if (values.telephone.trim().length < 6) next.telephone = 'Numéro trop court.'
    if (values.photo.trim()) {
      try {
        const url = new URL(values.photo.trim())
        if (!['http:', 'https:'].includes(url.protocol)) {
          next.photo = 'Utilisez une URL http(s).'
        }
      } catch {
        next.photo = 'URL de photo invalide.'
      }
    }
    if (!values.password) next.password = 'Le mot de passe est requis.'
    else if (values.password.length < 6)
      next.password = 'Le mot de passe doit contenir au moins 6 caractères.'
    if (!values.confirmPassword) next.confirmPassword = 'La confirmation est requise.'
    else if (values.password !== values.confirmPassword) {
      next.confirmPassword = 'Les mots de passe ne correspondent pas.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setServerError('')
    try {
      await register({
        nom: values.nom.trim(),
        prenom: values.prenom.trim(),
        email: values.email.trim(),
        telephone: values.telephone.trim(),
        photo: values.photo.trim() || undefined,
        password: values.password,
        confirmPassword: values.confirmPassword,
      })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setServerError(
        error.friendlyMessage || error.response?.data?.message || 'Inscription impossible.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-6 shadow-card sm:p-8">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-400 via-brand-500 to-sand-400"
        aria-hidden="true"
      />
      <div className="mb-6">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700 ring-1 ring-inset ring-brand-100">
          <UserPlus className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink-950">
          Inscription
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Créez un profil pour envoyer et accepter des rencontres géolocalisées.
        </p>
      </div>

      {serverError ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{serverError}</p>
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nom"
            name="nom"
            icon={User}
            autoComplete="family-name"
            placeholder="Durand"
            value={values.nom}
            onChange={handleChange}
            error={errors.nom}
            required
          />
          <Field
            label="Prénom"
            name="prenom"
            icon={User}
            autoComplete="given-name"
            placeholder="Alice"
            value={values.prenom}
            onChange={handleChange}
            error={errors.prenom}
            required
          />
          <Field
            label="Email"
            name="email"
            type="email"
            icon={Mail}
            autoComplete="email"
            placeholder="vous@exemple.com"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
            required
          />
          <Field
            label="Téléphone"
            name="telephone"
            type="tel"
            icon={Phone}
            autoComplete="tel"
            placeholder="06 00 00 00 00"
            value={values.telephone}
            onChange={handleChange}
            error={errors.telephone}
            required
          />
        </div>

        <Field
          label="Photo (URL, facultatif)"
          name="photo"
          type="url"
          icon={Image}
          placeholder="https://..."
          value={values.photo}
          onChange={handleChange}
          error={errors.photo}
          hint="Une image carrée rend le marqueur plus lisible sur la carte."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Mot de passe"
            name="password"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            placeholder="Votre mot de passe"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            required
          />
          <Field
            label="Confirmation"
            name="confirmPassword"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            placeholder="Répétez le mot de passe"
            value={values.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
            required
          />
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting} icon={UserPlus}>
          Créer mon compte
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Déjà inscrit ?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
          Se connecter
        </Link>
      </p>
    </div>
  )
}
