import { useEffect, useState, type FormEvent } from 'react'
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Loader2,
  KeyRound,
  Mail,
  Users,
  CheckCircle2,
} from 'lucide-react'
import { api } from '../../lib/api'
import type { AdminAccount } from '../../lib/types'
import { Button, Field, inputClass } from './ui'

function Notice({ kind, text }: { kind: 'ok' | 'err'; text: string }) {
  return (
    <p
      className={`rounded-xl border px-3.5 py-2.5 text-sm ${
        kind === 'ok'
          ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
          : 'border-red-400/20 bg-red-500/10 text-red-300'
      }`}
    >
      {text}
    </p>
  )
}

export default function SecurityTab({
  currentAdminId,
  currentEmail,
  onEmailChanged,
}: {
  currentAdminId?: string
  currentEmail?: string
  onEmailChanged?: (email: string) => void
}) {
  const [admins, setAdmins] = useState<AdminAccount[]>([])
  const [loadingAdmins, setLoadingAdmins] = useState(true)

  // Ajout admin
  const [newEmail, setNewEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [adding, setAdding] = useState(false)
  const [addMsg, setAddMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  // Mot de passe
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword2] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPw, setChangingPw] = useState(false)
  const [pwMsg, setPwMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  // Email
  const [email, setEmail] = useState(currentEmail ?? '')
  const [emailPassword, setEmailPassword] = useState('')
  const [changingEmail, setChangingEmail] = useState(false)
  const [emailMsg, setEmailMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const loadAdmins = async () => {
    setLoadingAdmins(true)
    try {
      setAdmins(await api.adminAccounts())
    } catch {
      /* l'erreur est affichée via les actions */
    } finally {
      setLoadingAdmins(false)
    }
  }

  useEffect(() => {
    loadAdmins()
  }, [])

  useEffect(() => {
    setEmail(currentEmail ?? '')
  }, [currentEmail])

  const addAdmin = async (e: FormEvent) => {
    e.preventDefault()
    setAddMsg(null)
    if (adminPassword.length < 8) {
      setAddMsg({ kind: 'err', text: 'Le mot de passe doit faire au moins 8 caractères.' })
      return
    }
    setAdding(true)
    try {
      const created = await api.addAdmin(newEmail.trim(), adminPassword)
      setAdmins((prev) => [...prev, created])
      setNewEmail('')
      setAdminPassword('')
      setAddMsg({ kind: 'ok', text: `Compte administrateur ajouté : ${created.email}` })
    } catch (err) {
      setAddMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Ajout impossible.' })
    } finally {
      setAdding(false)
    }
  }

  const removeAdmin = async (admin: AdminAccount) => {
    if (!window.confirm(`Retirer l'accès administrateur de « ${admin.email} » ?`)) return
    try {
      await api.removeAdmin(admin.id)
      setAdmins((prev) => prev.filter((a) => a.id !== admin.id))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Suppression impossible.')
    }
  }

  const changePassword = async (e: FormEvent) => {
    e.preventDefault()
    setPwMsg(null)
    if (newPassword.length < 8) {
      setPwMsg({ kind: 'err', text: 'Le nouveau mot de passe doit faire au moins 8 caractères.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ kind: 'err', text: 'Les deux nouveaux mots de passe ne correspondent pas.' })
      return
    }
    setChangingPw(true)
    try {
      await api.changePassword(currentPassword, newPassword)
      setPwMsg({ kind: 'ok', text: 'Mot de passe mis à jour avec succès.' })
      setCurrentPassword('')
      setNewPassword2('')
      setConfirmPassword('')
    } catch (err) {
      setPwMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Modification impossible.' })
    } finally {
      setChangingPw(false)
    }
  }

  const changeEmail = async (e: FormEvent) => {
    e.preventDefault()
    setEmailMsg(null)
    setChangingEmail(true)
    try {
      const result = await api.changeEmail(email.trim(), emailPassword)
      setEmailMsg({ kind: 'ok', text: `Email de connexion modifié : ${result.user.email}` })
      setEmailPassword('')
      onEmailChanged?.(result.user.email)
    } catch (err) {
      setEmailMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Modification impossible.' })
    } finally {
      setChangingEmail(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Administrateurs */}
      <section className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-electric">
            <Users size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Administrateurs</h2>
            <p className="text-xs text-metal">Comptes pouvant accéder au tableau de bord.</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {loadingAdmins && <li className="py-3 text-sm text-metal">Chargement…</li>}
          {admins.map((admin) => {
            const isSelf = admin.id === currentAdminId
            return (
              <li
                key={admin.id}
                className="flex items-center gap-3 rounded-2xl border border-white/5 bg-black/25 px-3.5 py-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-electric/15 text-electric">
                  <ShieldCheck size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {admin.email}
                    {isSelf && (
                      <span className="ml-2 rounded-full bg-electric/20 px-2 py-0.5 text-[10px] font-bold text-electric">
                        VOUS
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-metal">
                    Depuis le {new Date(admin.createdAt).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                {!isSelf && (
                  <button
                    onClick={() => removeAdmin(admin)}
                    className="rounded-lg bg-white/5 p-2 text-metal hover:bg-red-500/80 hover:text-white"
                    aria-label="Retirer cet administrateur"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        <form onSubmit={addAdmin} className="mt-4 space-y-3 rounded-2xl border border-dashed border-white/15 p-4">
          <p className="flex items-center gap-2 text-sm font-bold">
            <UserPlus size={16} className="text-electric" /> Ajouter le client / un autre admin
          </p>
          <Field label="Email de connexion">
            <input
              type="email"
              required
              className={inputClass}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="client@exemple.com"
            />
          </Field>
          <Field label="Mot de passe temporaire (8 caractères min.)">
            <input
              type="text"
              required
              className={inputClass}
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="À communiquer au client"
            />
          </Field>
          {addMsg && <Notice kind={addMsg.kind} text={addMsg.text} />}
          <Button type="submit" disabled={adding} className="w-full">
            {adding ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
            Créer le compte administrateur
          </Button>
        </form>
      </section>

      {/* Sécurité du compte connecté */}
      <div className="space-y-6">
        <section className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <Mail size={20} />
            </div>
            <h2 className="font-display text-lg font-bold">Email de connexion</h2>
          </div>
          <form onSubmit={changeEmail} className="mt-4 space-y-3">
            <Field label="Nouvel email">
              <input type="email" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Mot de passe actuel (pour confirmer)">
              <input
                type="password"
                required
                className={inputClass}
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            {emailMsg && <Notice kind={emailMsg.kind} text={emailMsg.text} />}
            <Button type="submit" variant="ghost" disabled={changingEmail} className="w-full">
              {changingEmail ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              Mettre à jour l’email
            </Button>
          </form>
        </section>

        <section className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-electric">
              <KeyRound size={20} />
            </div>
            <h2 className="font-display text-lg font-bold">Changer le mot de passe</h2>
          </div>
          <form onSubmit={changePassword} className="mt-4 space-y-3">
            <Field label="Mot de passe actuel">
              <input
                type="password"
                required
                className={inputClass}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            <Field label="Nouveau mot de passe (8 caractères min.)">
              <input
                type="password"
                required
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword2(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            <Field label="Confirmer le nouveau mot de passe">
              <input
                type="password"
                required
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>
            {pwMsg && <Notice kind={pwMsg.kind} text={pwMsg.text} />}
            <Button type="submit" disabled={changingPw} className="w-full">
              {changingPw ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
              Mettre à jour le mot de passe
            </Button>
          </form>
        </section>
      </div>
    </div>
  )
}
