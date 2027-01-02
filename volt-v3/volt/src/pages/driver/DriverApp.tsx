import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bike,
  Phone,
  MessageCircle,
  Navigation,
  MapPin,
  Loader2,
  LogOut,
  RefreshCw,
  CheckCircle2,
  Truck,
  User,
  Banknote,
  ClipboardList,
} from 'lucide-react'
import { api } from '../../lib/api'
import { formatPrice } from '../../data/products'
import type { Driver, DriverOrder, OrderItem } from '../../lib/types'

// ── Helpers ──────────────────────────────────────────────────

/** Normalise un numéro client local togolais pour les liens (tel / WhatsApp). */
function fullPhone(raw?: string | null): string {
  let digits = String(raw ?? '').replace(/[^\d]/g, '')
  if (digits.startsWith('00228')) digits = digits.slice(5)
  if (digits.startsWith('228')) return digits
  if (digits.length === 8) return `228${digits}`
  return digits
}

function mapsUrl(order: DriverOrder): string {
  if (order.latitude != null && order.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${order.latitude},${order.longitude}`
  }
  const destination = [order.customer_address, order.city, 'Togo'].filter(Boolean).join(', ')
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}

function parseItems(raw: DriverOrder['items']): OrderItem[] {
  if (Array.isArray(raw)) return raw as OrderItem[]
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}

const STATUS_LABEL: Record<string, string> = {
  nouvelle: 'Nouvelle',
  confirmee: 'Confirmée',
  en_preparation: 'En préparation',
  en_livraison: 'En livraison',
  livree: 'Livrée',
  annulee: 'Annulée',
}

function statusClass(status: string): string {
  switch (status) {
    case 'livree':
      return 'bg-emerald-500/15 text-emerald-300'
    case 'en_livraison':
      return 'bg-cyan-500/15 text-cyan-300'
    case 'annulee':
      return 'bg-red-500/15 text-red-300'
    default:
      return 'bg-amber-500/15 text-amber-300'
  }
}

function timeLabel(iso: string): string {
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

// ── Connexion ────────────────────────────────────────────────

function DriverLogin({ onLogin }: { onLogin: (driver: Driver) => void }) {
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const result = await api.driverLogin(phone, pin)
      onLogin(result.driver)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-electric/15 text-electric">
            <Bike size={32} />
          </div>
          <h1 className="font-display text-3xl font-bold">
            VOLT<span className="text-electric">.</span> Livreur
          </h1>
          <p className="mt-2 text-sm text-metal">
            Connecte-toi avec ton téléphone et ton code PIN à 4 chiffres.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-3xl border border-white/10 bg-panel p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-metal">
              Téléphone
            </label>
            <div className="relative">
              <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-metal" />
              <input
                type="tel"
                required
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="90 00 00 00"
                className="w-full rounded-xl border border-white/10 bg-black/30 py-3 pl-10 pr-3.5 text-base outline-none focus:border-electric"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-metal">
              Code PIN
            </label>
            <input
              type="password"
              required
              inputMode="numeric"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="••••"
              className="w-full rounded-xl border border-white/10 bg-black/30 px-3.5 py-3 text-center text-2xl tracking-[0.5em] outline-none focus:border-electric"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-electric py-3.5 text-base font-bold text-white transition hover:bg-electric/90 disabled:opacity-60"
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            Accéder à mes courses
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-metal/60">
          Code fourni par le gérant. En cas d’oubli, contacte le bureau.
        </p>
      </div>
    </div>
  )
}

// ── Carte d'une course ───────────────────────────────────────

function OrderCard({ order, onChanged }: { order: DriverOrder; onChanged: () => void }) {
  const [busy, setBusy] = useState<'start' | 'done' | null>(null)
  const items = parseItems(order.items)
  const phone = fullPhone(order.customer_phone)
  const inDelivery = order.status === 'en_livraison'
  const delivered = order.status === 'livree'

  const setStatus = async (status: 'en_livraison' | 'livree', kind: 'start' | 'done') => {
    setBusy(kind)
    try {
      await api.driverSetOrderStatus(order.id, status)
      onChanged()
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Action impossible.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-white/10 bg-panel">
      {/* En-tête */}
      <div className="flex items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-display text-base font-bold text-electric">{order.code}</span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusClass(order.status)}`}>
            {STATUS_LABEL[order.status] ?? order.status}
          </span>
        </div>
        <span className="text-[11px] text-metal">{timeLabel(order.created_at)}</span>
      </div>

      <div className="space-y-3 px-4 py-4">
        {/* Client + montant */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-semibold">
              <User size={15} className="shrink-0 text-metal" />
              <span className="truncate">{order.customer_name || 'Client'}</span>
            </p>
            <p className="mt-1 flex items-start gap-1.5 text-sm text-metal">
              <MapPin size={15} className="mt-0.5 shrink-0 text-electric" />
              <span>
                {[order.delivery_zone_name || order.city, order.customer_address]
                  .filter(Boolean)
                  .join(' — ')}
              </span>
            </p>
            {order.delivery_note && (
              <p className="mt-1 rounded-lg bg-amber-500/10 px-2 py-1 text-xs text-amber-200">
                📝 {order.delivery_note}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="flex items-center justify-end gap-1 text-[10px] uppercase tracking-wide text-metal">
              <Banknote size={12} /> À encaisser
            </p>
            <p className="font-display text-lg font-bold text-emerald-400">
              {order.total != null ? formatPrice(order.total) : 'À confirmer'}
            </p>
          </div>
        </div>

        {/* Articles */}
        <ul className="rounded-2xl bg-black/25 px-3 py-2 text-sm">
          {items.map((it, idx) => (
            <li key={idx} className="flex justify-between gap-2 py-0.5 text-metal">
              <span className="truncate">
                {it.qty}× {it.name}
                {it.color ? ` (${it.color})` : ''}
              </span>
            </li>
          ))}
          {items.length === 0 && <li className="py-1 text-metal">Détail indisponible</li>}
        </ul>

        {/* Actions contact */}
        <div className="grid grid-cols-3 gap-2">
          <a
            href={`tel:${phone}`}
            className="flex items-center justify-center gap-1.5 rounded-full bg-white/5 py-2.5 text-sm font-semibold hover:bg-white/10"
          >
            <Phone size={16} /> Appeler
          </a>
          <a
            href={`https://wa.me/${phone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-full bg-emerald-500/15 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/25"
          >
            <MessageCircle size={16} /> WhatsApp
          </a>
          <a
            href={mapsUrl(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-full bg-electric/15 py-2.5 text-sm font-semibold text-electric hover:bg-electric/25"
          >
            <Navigation size={16} /> Trajet
          </a>
        </div>

        {/* Action statut */}
        {!delivered && (
          <>
            {!inDelivery ? (
              <button
                onClick={() => setStatus('en_livraison', 'start')}
                disabled={busy !== null}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-cyan-500 py-3 text-sm font-bold text-white hover:bg-cyan-400 disabled:opacity-60"
              >
                {busy === 'start' ? <Loader2 size={17} className="animate-spin" /> : <Truck size={17} />}
                Démarrer la livraison
              </button>
            ) : (
              <button
                onClick={() => setStatus('livree', 'done')}
                disabled={busy !== null}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 py-3 text-sm font-bold text-white hover:bg-emerald-400 disabled:opacity-60"
              >
                {busy === 'done' ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                Confirmer : livrée & encaissée
              </button>
            )}
          </>
        )}
        {delivered && (
          <p className="flex items-center justify-center gap-1.5 rounded-full bg-emerald-500/10 py-2.5 text-sm font-semibold text-emerald-400">
            <CheckCircle2 size={16} /> Course terminée
          </p>
        )}
      </div>
    </article>
  )
}

// ── Accueil livreur ─────────────────────────────────────────

function DriverHome({ driver, onLogout }: { driver: Driver; onLogout: () => void }) {
  const [orders, setOrders] = useState<DriverOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'active' | 'history'>('active')

  const load = useCallback(async () => {
    try {
      setOrders(await api.driverOrders())
    } catch {
      /* ignore: l'utilisateur peut réessayer */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 30_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  const active = useMemo(
    () => orders.filter((o) => o.status !== 'livree' && o.status !== 'annulee'),
    [orders]
  )
  const history = useMemo(() => orders.filter((o) => o.status === 'livree'), [orders])
  const list = tab === 'active' ? active : history

  const logout = async () => {
    try {
      await api.driverLogout()
    } catch {
      /* même en cas d'erreur on revient au login */
    }
    onLogout()
  }

  return (
    <div className="min-h-screen bg-ink">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-electric/15 text-electric">
              <Bike size={22} />
            </div>
            <div>
              <p className="font-display text-lg font-bold leading-tight">
                VOLT<span className="text-electric">.</span> Livreur
              </p>
              <p className="text-[11px] text-metal">{driver.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={load}
              className="rounded-full p-2.5 text-metal hover:bg-white/10 hover:text-white"
              aria-label="Actualiser"
            >
              <RefreshCw size={18} />
            </button>
            <button
              onClick={logout}
              className="rounded-full p-2.5 text-metal hover:bg-red-500/15 hover:text-red-300"
              aria-label="Déconnexion"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-md gap-2 px-4 pb-3">
          <button
            onClick={() => setTab('active')}
            className={`flex-1 rounded-full py-2 text-sm font-bold transition-colors ${
              tab === 'active' ? 'bg-electric text-white' : 'bg-white/5 text-metal'
            }`}
          >
            À livrer ({active.length})
          </button>
          <button
            onClick={() => setTab('history')}
            className={`flex-1 rounded-full py-2 text-sm font-bold transition-colors ${
              tab === 'history' ? 'bg-electric text-white' : 'bg-white/5 text-metal'
            }`}
          >
            Historique ({history.length})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-3 px-4 py-5 pb-16">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={30} className="animate-spin text-electric" />
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-white/15 py-16 text-center">
            <ClipboardList size={38} className="text-metal/50" />
            <p className="max-w-[16rem] text-sm text-metal">
              {tab === 'active'
                ? 'Aucune course assignée pour le moment. Tire vers le bas pour actualiser.'
                : 'Aucune livraison terminée pour l’instant.'}
            </p>
          </div>
        ) : (
          list.map((order) => <OrderCard key={order.id} order={order} onChanged={load} />)
        )}
      </main>
    </div>
  )
}

// ── Point d'entrée ───────────────────────────────────────────

export default function DriverApp() {
  const [driver, setDriver] = useState<Driver | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    api
      .driverMe()
      .then((res) => setDriver(res.driver))
      .catch(() => setDriver(null))
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <Loader2 size={32} className="animate-spin text-electric" />
      </div>
    )
  }

  if (!driver) return <DriverLogin onLogin={setDriver} />
  return <DriverHome driver={driver} onLogout={() => setDriver(null)} />
}
