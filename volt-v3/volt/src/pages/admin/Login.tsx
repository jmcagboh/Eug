import { useState, type FormEvent } from 'react'
import { Lock, Mail, Loader2, ShieldCheck } from 'lucide-react'
import { api } from '../../lib/api'
import { Button, Field, inputClass } from './ui'

export default function Login({
  needsSetup,
  onSuccess,
}: {
  needsSetup: boolean
  onSuccess: () => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setupMode = needsSetup

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (setupMode && password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }

    setLoading(true)
    try {
      if (setupMode) {
        await api.setup(email.trim(), password)
      } else {
        await api.login(email.trim(), password)
      }
      onSuccess()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-electric/15 text-electric">
            {setupMode ? <ShieldCheck size={28} /> : <Lock size={26} />}
          </div>
          <h1 className="font-display text-3xl font-bold">
            VOLT<span className="text-electric">.</span> Admin
          </h1>
          <p className="mt-2 text-sm text-metal">
            {setupMode
              ? 'Première connexion : crée le compte administrateur de la boutique.'
              : 'Connecte-toi pour gérer les produits, les prix et les commandes.'}
          </p>
        </div>

        <form
          onSubmit={submit}
          className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-8 space-y-5"
        >
          <Field label="Adresse email">
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-metal" />
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@volt-togo.com"
                className={`${inputClass} pl-10`}
              />
            </div>
          </Field>

          <Field label="Mot de passe" hint={setupMode ? '8 caractères minimum.' : undefined}>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-metal" />
              <input
                type="password"
                required
                autoComplete={setupMode ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputClass} pl-10`}
              />
            </div>
          </Field>

          {setupMode && (
            <Field label="Confirmer le mot de passe">
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-metal" />
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </Field>
          )}

          {error && (
            <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 size={18} className="animate-spin" />}
            {setupMode ? 'Créer le compte et entrer' : 'Se connecter'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-metal/70">
          Accès réservé au propriétaire de la boutique.
        </p>
      </div>
    </div>
  )
}
