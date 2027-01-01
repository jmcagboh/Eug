import { useEffect, useState } from 'react'
import { Truck, Plus, Pencil, Trash2, Loader2, Save, MapPin } from 'lucide-react'
import { api } from '../../lib/api'
import { useCatalog } from '../../store/catalog'
import { formatPrice } from '../../data/products'
import type { DeliveryZone } from '../../lib/types'
import { Button, Field, Modal, Spinner, inputClass } from './ui'

function feeLabel(fee: number | null | undefined, currency: string) {
  return fee === null || fee === undefined ? 'Tarif à confirmer' : formatPrice(fee, currency)
}

export default function DeliveryTab() {
  const currency = useCatalog((s) => s.settings.currency)
  const threshold = useCatalog((s) => s.settings.freeDeliveryThreshold)
  const setSettings = useCatalog((s) => s.setSettings)

  const [zones, setZones] = useState<DeliveryZone[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [newName, setNewName] = useState('')
  const [newFee, setNewFee] = useState('')
  const [creating, setCreating] = useState(false)

  const [thresholdInput, setThresholdInput] = useState(threshold ? String(threshold) : '')
  const [savingThreshold, setSavingThreshold] = useState(false)
  const [thresholdMsg, setThresholdMsg] = useState<string | null>(null)

  const [editing, setEditing] = useState<DeliveryZone | null>(null)
  const [editName, setEditName] = useState('')
  const [editFee, setEditFee] = useState('')
  const [editSort, setEditSort] = useState('0')
  const [editActive, setEditActive] = useState(true)
  const [savingZone, setSavingZone] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setZones(await api.adminDeliveryZones())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    setThresholdInput(threshold ? String(threshold) : '')
  }, [threshold])

  const createZone = async () => {
    if (!newName.trim()) return
    setCreating(true)
    setError(null)
    try {
      const fee = newFee.trim() === '' ? null : Math.max(0, Math.round(Number(newFee) || 0))
      const created = await api.createDeliveryZone({ name: newName.trim(), fee })
      setZones((prev) => [...prev, created])
      setNewName('')
      setNewFee('')
      await useCatalog.getState().load(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Création impossible.')
    } finally {
      setCreating(false)
    }
  }

  const openEdit = (zone: DeliveryZone) => {
    setEditing(zone)
    setEditName(zone.name)
    setEditFee(zone.fee === null || zone.fee === undefined ? '' : String(zone.fee))
    setEditSort(String(zone.sortOrder ?? 0))
    setEditActive(zone.active !== false)
  }

  const saveEdit = async () => {
    if (!editing) return
    setSavingZone(true)
    try {
      const fee = editFee.trim() === '' ? null : Math.max(0, Math.round(Number(editFee) || 0))
      const updated = await api.updateDeliveryZone(editing.id, {
        name: editName.trim() || editing.name,
        fee,
        sortOrder: Number(editSort) || 0,
        active: editActive,
      })
      setZones((prev) => prev.map((z) => (z.id === editing.id ? updated : z)))
      setEditing(null)
      await useCatalog.getState().load(true)
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Enregistrement impossible.')
    } finally {
      setSavingZone(false)
    }
  }

  const removeZone = async (zone: DeliveryZone) => {
    if (!window.confirm(`Supprimer la zone « ${zone.name} » ?`)) return
    try {
      await api.deleteDeliveryZone(zone.id)
      setZones((prev) => prev.filter((z) => z.id !== zone.id))
      await useCatalog.getState().load(true)
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Suppression impossible.')
    }
  }

  const toggleActive = async (zone: DeliveryZone) => {
    try {
      const updated = await api.updateDeliveryZone(zone.id, { active: zone.active === false })
      setZones((prev) => prev.map((z) => (z.id === zone.id ? updated : z)))
      await useCatalog.getState().load(true)
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Mise à jour impossible.')
    }
  }

  const saveThreshold = async () => {
    setSavingThreshold(true)
    setThresholdMsg(null)
    try {
      const value = thresholdInput.trim() === '' ? null : Math.max(0, Math.round(Number(thresholdInput) || 0))
      const updated = await api.updateSettings({ freeDeliveryThreshold: value })
      setSettings({ freeDeliveryThreshold: updated.freeDeliveryThreshold ?? null })
      setThresholdMsg('Seuil enregistré.')
      setTimeout(() => setThresholdMsg(null), 2500)
    } catch (e) {
      setThresholdMsg(e instanceof Error ? e.message : 'Erreur.')
    } finally {
      setSavingThreshold(false)
    }
  }

  if (loading) return <Spinner label="Chargement des zones…" />

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {/* Seuil de livraison gratuite */}
      <div className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Truck size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Livraison gratuite</h2>
            <p className="text-xs text-metal">
              À partir de quel montant de sous-total la livraison payante devient-elle offerte ?
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <Field label={`Seuil en ${currency} (vide = désactivé)`}>
            <input
              type="number"
              min={0}
              className={`${inputClass} sm:w-56`}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
              placeholder="Ex. 30000"
            />
          </Field>
          <Button onClick={saveThreshold} disabled={savingThreshold} className="shrink-0">
            {savingThreshold ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Enregistrer
          </Button>
          {thresholdMsg && <span className="pb-2.5 text-xs text-emerald-400">{thresholdMsg}</span>}
        </div>
      </div>

      {/* Liste des zones */}
      <div className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6">
        <h2 className="mb-1 font-display text-lg font-bold">Zones & frais de livraison</h2>
        <p className="mb-4 text-xs text-metal">
          Ces zones s’affichent dans le formulaire de commande. Laisse le frais vide pour « tarif à
          confirmer ».
        </p>

        <div className="space-y-2.5">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className={`flex items-center gap-3 rounded-2xl border border-white/5 bg-black/25 p-3.5 ${
                zone.active === false ? 'opacity-50' : ''
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric/15 text-electric">
                <MapPin size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{zone.name}</p>
                <p className="text-xs text-electric">{feeLabel(zone.fee, currency)}</p>
              </div>
              <button
                onClick={() => toggleActive(zone)}
                className={`hidden sm:inline-flex rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  zone.active === false
                    ? 'bg-white/10 text-metal'
                    : 'bg-emerald-500/15 text-emerald-300'
                }`}
                title="Activer / désactiver"
              >
                {zone.active === false ? 'Inactive' : 'Active'}
              </button>
              <button
                onClick={() => openEdit(zone)}
                className="rounded-lg bg-white/5 p-2 text-metal hover:bg-electric hover:text-white"
                aria-label="Modifier la zone"
              >
                <Pencil size={16} />
              </button>
              <button
                onClick={() => removeZone(zone)}
                className="rounded-lg bg-white/5 p-2 text-metal hover:bg-red-500/80 hover:text-white"
                aria-label="Supprimer la zone"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {zones.length === 0 && (
            <p className="py-6 text-center text-sm text-metal">Aucune zone pour le moment.</p>
          )}
        </div>

        {/* Ajout rapide */}
        <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-dashed border-white/15 p-3.5 sm:flex-row sm:items-center">
          <input
            className={`${inputClass} flex-1`}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nouvelle zone (ex. Lomé — Bè)"
          />
          <input
            type="number"
            min={0}
            className={`${inputClass} sm:w-44`}
            value={newFee}
            onChange={(e) => setNewFee(e.target.value)}
            placeholder={`Frais ${currency} (vide = à confirmer)`}
          />
          <Button onClick={createZone} disabled={creating || !newName.trim()} className="shrink-0">
            {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Ajouter
          </Button>
        </div>
      </div>

      {/* Modale d'édition */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Modifier la zone">
        <div className="space-y-4">
          <Field label="Nom de la zone">
            <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} />
          </Field>
          <Field label={`Frais de livraison (${currency})`} hint="Vide = tarif à confirmer. 0 = gratuit / retrait.">
            <input type="number" min={0} className={inputClass} value={editFee} onChange={(e) => setEditFee(e.target.value)} />
          </Field>
          <Field label="Ordre d'affichage">
            <input type="number" className={inputClass} value={editSort} onChange={(e) => setEditSort(e.target.value)} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-metal cursor-pointer">
            <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} className="h-4 w-4 accent-[#3478F6]" />
            Zone active et visible au commande
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditing(null)}>Annuler</Button>
            <Button onClick={saveEdit} disabled={savingZone}>
              {savingZone && <Loader2 size={16} className="animate-spin" />}
              Enregistrer
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
