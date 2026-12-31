import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Save, MessageCircle, Coins } from 'lucide-react'
import { api } from '../../lib/api'
import { useCatalog } from '../../store/catalog'
import { Button, Field, inputClass } from './ui'

export default function SettingsTab() {
  const settings = useCatalog((s) => s.settings)
  const setSettings = useCatalog((s) => s.setSettings)

  const [whatsapp, setWhatsapp] = useState(settings.whatsappNumber)
  const [currency, setCurrency] = useState(settings.currency)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    setWhatsapp(settings.whatsappNumber)
    setCurrency(settings.currency)
  }, [settings])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setMessage(null)
    const digits = whatsapp.replace(/[^\d]/g, '')
    if (digits.length < 8) {
      setMessage({
        type: 'err',
        text: 'Numéro invalide : entre le numéro au format international sans « + » (ex. 22898606917).',
      })
      return
    }
    setSaving(true)
    try {
      const updated = await api.updateSettings({
        whatsappNumber: digits,
        currency: currency.trim().toUpperCase() || 'FCFA',
      })
      setSettings(updated)
      setWhatsapp(updated.whatsappNumber)
      setMessage({ type: 'ok', text: 'Réglages enregistrés. Le site public est mis à jour immédiatement.' })
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Enregistrement impossible.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="max-w-xl space-y-6">
      <div className="rounded-3xl border border-white/10 bg-panel p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <MessageCircle size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">WhatsApp des commandes</h2>
            <p className="text-xs text-metal">
              Tous les boutons WhatsApp du site utilisent ce numéro.
            </p>
          </div>
        </div>

        <Field
          label="Numéro WhatsApp (format international, sans +)"
          hint="Exemple pour le Togo : 22898606917 (228 + numéro à 8 chiffres)."
        >
          <input
            className={inputClass}
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            inputMode="numeric"
            placeholder="22898606917"
          />
        </Field>

        <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-metal">
          Aperçu du lien :{' '}
          <span className="text-emerald-300 break-all">https://wa.me/{whatsapp.replace(/[^\d]/g, '') || '…'}</span>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-panel p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric/15 text-electric">
            <Coins size={20} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold">Devise</h2>
            <p className="text-xs text-metal">Affichée après chaque prix (par défaut FCFA).</p>
          </div>
        </div>

        <Field label="Code devise">
          <input
            className={`${inputClass} max-w-[160px]`}
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            maxLength={8}
            placeholder="FCFA"
          />
        </Field>
      </div>

      {message && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === 'ok'
              ? 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300'
              : 'border-red-400/20 bg-red-500/10 text-red-300'
          }`}
        >
          {message.text}
        </p>
      )}

      <Button type="submit" disabled={saving}>
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        Enregistrer les réglages
      </Button>
    </form>
  )
}
