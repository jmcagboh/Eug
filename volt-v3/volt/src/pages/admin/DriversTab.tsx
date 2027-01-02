import { useEffect, useState, type FormEvent } from 'react'
import { Bike, Plus, Trash2, Loader2, Phone, KeyRound, Pencil, X, Check } from 'lucide-react'
import { api } from '../../lib/api'
import type { Driver } from '../../lib/types'
import { Button, Field, Modal, inputClass } from './ui'

export default function DriversTab() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [creating, setCreating] = useState(false)

  const [editing, setEditing] = useState<Driver | null>(null)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editPin, setEditPin] = useState('')
  const [editActive, setEditActive] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setDrivers(await api.adminDrivers())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setCreating(true)
    setError(null)
    try {
      const driver = await api.createDriver({ name: name.trim(), phone: phone.trim(), pin: pin.trim() })
      setDrivers((prev) => [...prev, driver])
      setName('')
      setPhone('')
      setPin('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Création impossible.')
    } finally {
      setCreating(false)
    }
  }

  const openEdit = (d: Driver) => {
    setEditing(d)
    setEditName(d.name)
    setEditPhone(d.phone ?? '')
    setEditPin('')
    setEditActive(d.active !== false)
  }

  const saveEdit = async () => {
    if (!editing) return
    setSaving(true)
    try {
      const updated = await api.updateDriver(editing.id, {
        name: editName.trim(),
        phone: editPhone.trim(),
        active: editActive,
        ...(editPin.trim() ? { pin: editPin.trim() } : {}),
      })
      setDrivers((prev) => prev.map((d) => (d.id === editing.id ? { ...d, ...updated } : d)))
      setEditing(null)
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (d: Driver) => {
    if (!window.confirm(`Supprimer le livreur « ${d.name} » ? L’historique de ses courses sera conservé.`)) return
    try {
      await api.deleteDriver(d.id)
      setDrivers((prev) => prev.filter((x) => x.id !== d.id))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Suppression impossible.')
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      )}

      {/* Création */}
      <form onSubmit={create} className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-electric">
            <Bike size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Nouveau livreur</h2>
            <p className="text-xs text-metal">
              Il se connectera sur <span className="font-semibold text-electric">/livreur</span> avec son téléphone et son PIN.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Field label="Nom">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Kodjo" required />
          </Field>
          <Field label="Téléphone">
            <input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="90 00 00 00" required />
          </Field>
          <Field label="PIN (4-8 chiffres)">
            <input className={inputClass} value={pin} onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" maxLength={8} placeholder="1234" required />
          </Field>
        </div>
        <Button type="submit" disabled={creating} className="mt-3">
          {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          Créer le compte livreur
        </Button>
      </form>

      {/* Liste */}
      <div className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold">Livreurs de l’équipe</h2>
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 size={26} className="animate-spin text-electric" />
          </div>
        ) : drivers.length === 0 ? (
          <p className="py-8 text-center text-sm text-metal">
            Aucun livreur. Crée le premier compte ci-dessus.
          </p>
        ) : (
          <div className="space-y-2.5">
            {drivers.map((d) => (
              <div key={d.id} className={`flex items-center gap-3 rounded-2xl border border-white/5 bg-black/25 p-3.5 ${d.active === false ? 'opacity-50' : ''}`}>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-electric/15 text-electric">
                  <Bike size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">
                    {d.name}
                    {d.active === false && <span className="ml-2 text-[10px] font-bold uppercase text-metal">inactif</span>}
                  </p>
                  <p className="flex items-center gap-3 text-xs text-metal">
                    <span className="inline-flex items-center gap-1"><Phone size={12} /> {d.phone}</span>
                    <span>{d.deliveries ?? 0} course(s)</span>
                  </p>
                </div>
                <button onClick={() => openEdit(d)} className="rounded-lg bg-white/5 p-2 text-metal hover:bg-electric hover:text-white" aria-label="Modifier">
                  <Pencil size={16} />
                </button>
                <button onClick={() => remove(d)} className="rounded-lg bg-white/5 p-2 text-metal hover:bg-red-500/80 hover:text-white" aria-label="Supprimer">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modale édition */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Modifier le livreur">
        <div className="space-y-4">
          <Field label="Nom">
            <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} />
          </Field>
          <Field label="Téléphone">
            <input className={inputClass} value={editPhone} onChange={(e) => setEditPhone(e.target.value)} inputMode="tel" />
          </Field>
          <Field label="Nouveau PIN (laisser vide pour conserver)">
            <div className="relative">
              <KeyRound size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-metal" />
              <input className={`${inputClass} pl-10`} value={editPin} onChange={(e) => setEditPin(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" maxLength={8} placeholder="••••" />
            </div>
          </Field>
          <label className="flex items-center gap-2 text-sm text-metal cursor-pointer">
            <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} className="h-4 w-4 accent-[#3478F6]" />
            Compte actif (peut se connecter)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditing(null)}><X size={16} /> Annuler</Button>
            <Button onClick={saveEdit} disabled={saving}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Enregistrer
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
