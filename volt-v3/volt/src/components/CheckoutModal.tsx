import { useMemo, useState } from 'react'
import {
  X,
  Loader2,
  MapPin,
  Navigation,
  User,
  Phone,
  Home,
  FileText,
  CheckCircle2,
  Truck,
} from 'lucide-react'
import { useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'
import { formatPrice } from '../data/products'
import { api } from '../lib/api'
import {
  deliveryFeeFor,
  hasUnpricedItems,
  isUuid,
  subtotal,
  unitPrice,
} from '../lib/pricing'

type Geo = { lat: number; lng: number }

type Errors = Partial<Record<'name' | 'phone' | 'zone' | 'address', string>>

export default function CheckoutModal({
  open,
  onClose,
  onPlaced,
}: {
  open: boolean
  onClose: () => void
  onPlaced?: () => void
}) {
  const { items, clear } = useCart()
  const products = useCatalog((s) => s.products)
  const settings = useCatalog((s) => s.settings)

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [zoneId, setZoneId] = useState('')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [geo, setGeo] = useState<Geo | null>(null)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  const zones = settings.deliveryZones ?? []
  const zone = useMemo(() => zones.find((z) => z.id === zoneId) ?? null, [zones, zoneId])

  const unpriced = hasUnpricedItems(items, products)
  const sub = subtotal(items, products)
  const fee = deliveryFeeFor(zone, sub, settings.freeDeliveryThreshold)
  const totalKnown = !unpriced && fee !== null
  const grandTotal = totalKnown ? sub + (fee ?? 0) : null

  if (!open) return null

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeoError('La géolocalisation n’est pas disponible sur cet appareil.')
      return
    }
    setLocating(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocating(false)
      },
      () => {
        setGeoError('Position refusée ou indisponible. Tu peux saisir l’adresse manuellement.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    )
  }

  const buildMessage = (orderCode?: string) => {
    const lines = items.map((i) => {
      const price = unitPrice(i.id, i.price, products)
      const line = price === null ? null : price * i.quantity
      return `• ${i.name} (${i.color}) x${i.quantity} — ${formatPrice(line, settings.currency)}`
    })
    const feeText =
      fee === null ? 'à confirmer' : formatPrice(fee, settings.currency)
    const header = orderCode
      ? [`Commande ${orderCode}`, 'Bonjour Volt, je souhaite commander :']
      : ['Bonjour Volt, je souhaite commander :']

    const priceBlock = [
      ...lines,
      '',
      unpriced
        ? 'Prix des articles : à confirmer'
        : `Sous-total articles : ${formatPrice(sub, settings.currency)}`,
      `Livraison — ${zone?.name ?? 'zone non choisie'} : ${feeText}`,
      grandTotal !== null
        ? `TOTAL : ${formatPrice(grandTotal, settings.currency)}`
        : 'Total : à confirmer (articles et/ou livraison)',
    ]

    const deliveryBlock = [
      '',
      '━━━ LIVRAISON ━━━',
      `Nom : ${name.trim()}`,
      `Téléphone : ${phone.trim()}`,
      `Zone / ville : ${zone?.name ?? ''}`,
      `Adresse (quartier, rue) : ${address.trim()}`,
      note.trim() ? `Repère / note : ${note.trim()}` : null,
      geo ? `Position GPS : https://www.google.com/maps?q=${geo.lat},${geo.lng}` : null,
    ].filter(Boolean) as string[]

    return [...header, ...priceBlock, ...deliveryBlock].join('\n')
  }

  const validate = (): Errors => {
    const next: Errors = {}
    if (name.trim().length < 2) next.name = 'Indique le nom du destinataire.'
    if (phone.replace(/[^\d]/g, '').length < 8) next.phone = 'Numéro de téléphone invalide.'
    if (!zoneId) next.zone = 'Choisis une zone de livraison.'
    if (address.trim().length < 5) next.address = 'Précise le quartier / la rue / un repère.'
    return next
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const validation = validate()
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSubmitting(true)
    // Ouverture synchrone de l'onglet WhatsApp pour éviter le blocage des popups.
    const popup = window.open('about:blank', '_blank')

    const message = buildMessage()
    let code: string | undefined
    try {
      const order = await api.createOrder({
        items: items.map((i) => ({
          productId: i.id,
          name: i.name,
          color: i.color,
          qty: i.quantity,
          unitPrice: unitPrice(i.id, i.price, products),
        })),
        total: grandTotal,
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerAddress: address.trim(),
        city: zone?.name ?? null,
        deliveryZoneId: zone && isUuid(zone.id) ? zone.id : null,
        deliveryZoneName: zone?.name ?? null,
        deliveryFee: fee,
        latitude: geo?.lat ?? null,
        longitude: geo?.lng ?? null,
        deliveryNote: note.trim() || null,
        message,
      })
      code = order.code
    } catch {
      // La commande part quand même sur WhatsApp même si l'enregistrement échoue.
    }

    const url = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
      buildMessage(code)
    )}`
    if (popup) popup.location.href = url
    else window.open(url, '_blank', 'noopener,noreferrer')

    clear()
    setSubmitting(false)
    onPlaced?.()
    onClose()
  }

  const inputCls =
    'w-full rounded-xl bg-black/30 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-metal/50 outline-none focus:border-electric focus:ring-1 focus:ring-electric/40 transition'
  const labelCls = 'mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-metal'

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <form
        onSubmit={submit}
        className="relative flex max-h-[94vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-panel shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Truck size={20} className="text-electric" />
            Livraison & commande
          </h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full p-2 text-metal hover:bg-white/10 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {/* Récapitulatif */}
          <div className="rounded-2xl border border-white/5 bg-black/25 p-3.5 text-sm">
            <div className="flex justify-between text-metal">
              <span>{items.reduce((n, i) => n + i.quantity, 0)} article(s)</span>
              <span>{unpriced ? 'Prix à confirmer' : formatPrice(sub, settings.currency)}</span>
            </div>
            <div className="mt-1 flex justify-between text-metal">
              <span>Livraison{zone ? ` · ${zone.name}` : ''}</span>
              <span>{fee === null ? 'À confirmer' : formatPrice(fee, settings.currency)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-white/10 pt-2 font-bold text-white">
              <span>Total estimé</span>
              <span className="text-electric">
                {grandTotal !== null ? formatPrice(grandTotal, settings.currency) : 'À confirmer'}
              </span>
            </div>
          </div>

          <div>
            <label className={labelCls}><User size={13} /> Nom complet *</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Aïcha K." />
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
          </div>

          <div>
            <label className={labelCls}><Phone size={13} /> Téléphone (WhatsApp) *</label>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="Ex. 90 12 34 56" />
            {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone}</p>}
          </div>

          <div>
            <label className={labelCls}><Truck size={13} /> Zone / ville de livraison *</label>
            <select className={inputCls} value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
              <option value="" className="bg-panel">— Choisir une zone —</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id} className="bg-panel">
                  {z.name} · {z.fee === null ? 'tarif à confirmer' : formatPrice(z.fee, settings.currency)}
                </option>
              ))}
            </select>
            {errors.zone && <p className="mt-1 text-xs text-red-400">{errors.zone}</p>}
          </div>

          <div>
            <label className={labelCls}><Home size={13} /> Quartier, rue / adresse *</label>
            <textarea
              className={`${inputCls} min-h-[68px] resize-y`}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ex. Quartier Administratif, rue 12, près de…"
            />
            {errors.address && <p className="mt-1 text-xs text-red-400">{errors.address}</p>}
          </div>

          <div>
            <label className={labelCls}><FileText size={13} /> Point de repère / note (optionnel)</label>
            <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Étage, couleur du portail, créneau…" />
          </div>

          {/* Géolocalisation */}
          <div className="rounded-2xl border border-white/5 bg-black/25 p-3.5">
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="inline-flex items-center gap-2 rounded-full border border-electric/40 bg-electric/10 px-4 py-2 text-sm font-semibold text-electric transition hover:bg-electric/20 disabled:opacity-60"
            >
              {locating ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
              {geo ? 'Mettre à jour ma position GPS' : 'Envoyer ma position GPS'}
            </button>
            {geo && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 size={14} /> Position capturée ({geo.lat.toFixed(5)}, {geo.lng.toFixed(5)}) — le livreur aura le lien.
              </p>
            )}
            {geoError && <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-400"><MapPin size={14} className="mt-0.5 shrink-0" /> {geoError}</p>}
            {!geo && !geoError && (
              <p className="mt-2 text-[11px] leading-relaxed text-metal/80">
                Recommandé pour les livraisons à Lomé : ton GPS aide le livreur à te trouver sans adresse précise.
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-4">
          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-electric py-3.5 text-sm font-bold text-white transition-colors hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? <Loader2 size={18} className="animate-spin" /> : <MapPin size={18} />}
            {submitting ? 'Préparation…' : 'Confirmer et commander sur WhatsApp'}
          </button>
          <p className="mt-2 text-center text-[11px] text-metal/70">
            La commande et ses infos de livraison sont envoyées sur WhatsApp au {settings.whatsappNumber}.
          </p>
        </div>
      </form>
    </div>
  )
}
