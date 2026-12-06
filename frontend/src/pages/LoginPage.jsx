import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Lock, LogIn, Mail } from 'lucide-react'
import { Button } from '../components/common/Button'
import { Field } from '../components/common/Field'
import { useAuth } from '../hooks/useAuth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/dashboard'

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setServerError('')
  }

  const validate = () => {
    const next = {}
    if (!values.email.trim()) next.email = 'L’email est requis.'
    else if (!EMAIL_PATTERN.test(values.email.trim())) next.email = 'Format d’email invalide.'
    if (!values.password) next.password = 'Le mot de passe est requis.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setServerError('')
    try {
      await login({ email: values.email.trim(), password: values.password })
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setServerError(
        error.friendlyMessage || error.response?.data?.message || 'Connexion impossible.',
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
          <LogIn className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink-950">
          Connexion
        </h1>
        <p className="mt-1 text-sm text-slate-500">Accédez à votre espace de rencontre.</p>
      </div>

      {serverError ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{serverError}</p>
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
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
          label="Mot de passe"
          name="password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          required
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting} icon={LogIn}>
          Se connecter
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Pas encore de compte ?{' '}
        <Link to="/register" className="font-semibold text-brand-700 hover:text-brand-800">
          Créer un compte
        </Link>
      </p>
    </div>
  )
}
