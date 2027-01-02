import { useEffect, useMemo, useState } from 'react'
import {
  ClipboardList,
  ChevronDown,
  MessageSquareText,
  MapPin,
  Phone,
  User,
  Navigation,
  FileText,
  Truck,
  Bike,
  Trash2,
  CheckCircle2,
  X,
  PackageCheck,
} from 'lucide-react'
import { api } from '../../lib/api'
import type { Driver, Order, OrderItem, OrderStatus } from '../../lib/types'
import { formatPrice } from '../../data/products'
import { Spinner, StatusBadge, STATUS_OPTIONS } from './ui'

const FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'nouvelle', label: 'En attente' },
  { value: 'confirmee', label: 'Confirmées' },
  { value: 'en_preparation', label: 'En préparation' },
  { value: 'en_livraison', label: 'En livraison' },
  { value: 'livree', label: 'Livrées' },
  { value: 'annulee', label: 'Annulées' },
]

function parseItems(raw: Order['items'] | string): OrderItem[] {
  if (Array.isArray(raw)) return raw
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

function formatDate(value: string): string {
  try {
    return new Date(value).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return value
  }
}

export default function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [assigningId, setAssigningId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [ordersData, driversData] = await Promise.all([
        api.adminOrders(),
        api.adminDrivers().catch(() => [] as Driver[]),
      ])
      setOrders(ordersData)
      setDrivers(driversData)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const removeOrder = async (order: Order) => {
    const message = order.stock_deducted
      ? `Supprimer la commande ${order.code} ? Le stock qui avait été déduit sera restitué. Action irréversible.`
      : `Supprimer la commande ${order.code} ? Action irréversible.`
    if (!window.confirm(message)) return
    try {
      await api.deleteOrder(order.id)
      setOrders((prev) => prev.filter((o) => o.id !== order.id))
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Suppression impossible.')
    }
  }

  const assignDriver = async (order: Order, driverId: string) => {
    setAssigningId(order.id)
    try {
      await api.assignOrder(order.id, driverId || null)
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                driver_id: driverId || null,
                driver_name: drivers.find((d) => d.id === driverId)?.name ?? null,
              }
            : o
        )
      )
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Assignation impossible.')
    } finally {
      setAssigningId(null)
    }
  }

  const filtered = useMemo(
    () => (filter === 'all' ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  )

  const changeStatus = async (order: Order, status: OrderStatus) => {
    setSavingId(order.id)
    try {
      await api.setOrderStatus(order.id, status)
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)))
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Mise à jour impossible.')
    } finally {
      setSavingId(null)
    }
  }

  if (loading) return <Spinner label="Chargement des commandes…" />

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.value
                ? 'bg-electric text-white'
                : 'bg-white/5 text-metal hover:bg-white/10 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-white/15 py-16 text-center">
          <ClipboardList size={36} className="text-metal/60" />
          <p className="max-w-xs text-sm text-metal">
            {filter === 'all'
              ? 'Aucune commande enregistrée pour le moment. Les commandes passées via le panier apparaîtront ici.'
              : 'Aucune commande dans ce statut.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const items = parseItems(order.items)
            const isOpen = expanded === order.id
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-white/5 bg-panel p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-base font-bold text-electric">
                        {order.code}
                      </span>
                      <StatusBadge status={order.status} />
                      {order.stock_deducted && (
                        <span
                          title="Le stock de ces modèles a été déduit"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300"
                        >
                          <PackageCheck size={11} /> Stock déduit
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-metal">{formatDate(order.created_at)}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">
                      {order.total === null || order.total === undefined
                        ? 'Prix à confirmer'
                        : formatPrice(order.total)}
                    </span>
                    <select
                      value={order.status}
                      disabled={savingId === order.id}
                      onChange={(e) => changeStatus(order, e.target.value as OrderStatus)}
                      className="rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-xs font-semibold outline-none focus:border-electric disabled:opacity-50"
                      aria-label="Changer le statut"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value} className="bg-panel">
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => removeOrder(order)}
                      aria-label="Supprimer la commande"
                      title="Supprimer"
                      className="rounded-full bg-white/5 p-2 text-metal transition-colors hover:bg-red-500/80 hover:text-white"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {order.status === 'nouvelle' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-400/15 bg-amber-500/5 px-3 py-2.5">
                    <button
                      onClick={() => changeStatus(order, 'confirmee')}
                      disabled={savingId === order.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} /> Confirmer
                    </button>
                    <button
                      onClick={() => changeStatus(order, 'annulee')}
                      disabled={savingId === order.id}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3.5 py-1.5 text-xs font-bold text-red-300 transition hover:bg-red-500/15 disabled:opacity-50"
                    >
                      <X size={14} /> Annuler
                    </button>
                    <span className="text-[10px] leading-snug text-metal">
                      Demande WhatsApp en attente — le stock n’est déduit qu’à la confirmation.
                    </span>
                  </div>
                )}

                <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/5 bg-black/25 px-3 py-2">
                  <Bike size={15} className="shrink-0 text-electric" />
                  <select
                    value={order.driver_id ?? ''}
                    disabled={assigningId === order.id}
                    onChange={(e) => assignDriver(order, e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold outline-none disabled:opacity-50"
                    aria-label="Assigner un livreur"
                  >
                    <option value="" className="bg-panel">
                      {drivers.length === 0
                        ? 'Aucun livreur — crée un compte dans l’onglet Livreurs'
                        : 'Non assignée — choisir un livreur…'}
                    </option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id} className="bg-panel">
                        {d.name}
                        {d.active === false ? ' (inactif)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <ul className="mt-3 space-y-1 text-sm">
                  {items.map((item, index) => (
                    <li key={index} className="flex justify-between gap-3 text-metal">
                      <span className="min-w-0 truncate">
                        <span className="text-white">{item.qty}×</span> {item.name}
                        {item.color ? <span className="text-metal/70"> ({item.color})</span> : null}
                      </span>
                      <span className="shrink-0">
                        {item.unitPrice === null || item.unitPrice === undefined
                          ? '—'
                          : formatPrice(item.unitPrice * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                {(order.customer_name ||
                  order.customer_phone ||
                  order.customer_address ||
                  order.delivery_zone_name ||
                  order.city ||
                  order.latitude != null) && (
                  <div className="mt-3 space-y-1.5 rounded-xl border border-electric/20 bg-electric/5 p-3 text-xs">
                    <p className="flex items-center gap-1.5 font-bold text-electric">
                      <Truck size={14} /> Livraison
                    </p>
                    {order.customer_name && (
                      <p className="flex items-center gap-2 text-metal">
                        <User size={13} className="shrink-0" /> {order.customer_name}
                      </p>
                    )}
                    {order.customer_phone && (
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="flex items-center gap-2 text-metal hover:text-electric"
                      >
                        <Phone size={13} className="shrink-0" /> {order.customer_phone}
                      </a>
                    )}
                    {(order.delivery_zone_name || order.city) && (
                      <p className="flex items-center gap-2 text-metal">
                        <MapPin size={13} className="shrink-0" />
                        {order.delivery_zone_name || order.city}
                        {order.delivery_fee != null && (
                          <span className="font-semibold text-electric">
                            · {formatPrice(order.delivery_fee)}
                          </span>
                        )}
                      </p>
                    )}
                    {order.customer_address && (
                      <p className="flex items-start gap-2 text-metal">
                        <MapPin size={13} className="mt-0.5 shrink-0" /> {order.customer_address}
                      </p>
                    )}
                    {order.delivery_note && (
                      <p className="flex items-start gap-2 text-metal">
                        <FileText size={13} className="mt-0.5 shrink-0" /> {order.delivery_note}
                      </p>
                    )}
                    {order.latitude != null && order.longitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 pt-0.5 font-semibold text-electric hover:underline"
                      >
                        <Navigation size={13} /> Ouvrir la position GPS
                      </a>
                    )}
                  </div>
                )}

                {order.message && (
                  <div className="mt-3">
                    <button
                      onClick={() => setExpanded(isOpen ? null : order.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-electric hover:underline"
                    >
                      <MessageSquareText size={14} />
                      Message WhatsApp
                      <ChevronDown
                        size={14}
                        className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-white/10 bg-black/40 p-3 text-xs leading-relaxed text-metal">
                        {order.message}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
