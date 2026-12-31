import { useEffect, useState, type ReactNode } from 'react'
import { Package, ClipboardList, BellRing, CheckCircle2, TrendingUp } from 'lucide-react'
import { api } from '../../lib/api'
import type { Order } from '../../lib/types'
import type { Product } from '../../data/products'
import { Spinner, StatusBadge } from './ui'

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: ReactNode
  label: string
  value: string | number
  accent: string
}) {
  return (
    <div className="rounded-2xl border border-white/5 bg-panel p-5">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
        {icon}
      </div>
      <p className="font-display text-3xl font-bold leading-none">{value}</p>
      <p className="mt-1.5 text-xs text-metal">{label}</p>
    </div>
  )
}

export default function DashboardTab({
  onNavigate,
}: {
  onNavigate: (tab: 'products' | 'orders' | 'settings') => void
}) {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.adminProducts(), api.adminOrders()])
      .then(([p, o]) => {
        setProducts(p)
        setOrders(o)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
  }, [])

  if (error) {
    return (
      <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {error}
      </p>
    )
  }
  if (!products || !orders) return <Spinner label="Chargement du tableau de bord…" />

  const activeProducts = products.filter((p) => p.active !== false).length
  const newOrders = orders.filter((o) => o.status === 'nouvelle').length
  const delivered = orders.filter((o) => o.status === 'livree').length
  const recent = orders.slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Package size={20} />}
          accent="bg-electric/15 text-electric"
          value={products.length}
          label={`Produits (${activeProducts} en ligne)`}
        />
        <StatCard
          icon={<ClipboardList size={20} />}
          accent="bg-purple-500/15 text-purple-300"
          value={orders.length}
          label="Commandes au total"
        />
        <StatCard
          icon={<BellRing size={20} />}
          accent="bg-amber-500/15 text-amber-300"
          value={newOrders}
          label="Nouvelles commandes"
        />
        <StatCard
          icon={<CheckCircle2 size={20} />}
          accent="bg-emerald-500/15 text-emerald-300"
          value={delivered}
          label="Commandes livrées"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="rounded-3xl border border-white/5 bg-panel p-5 sm:p-6 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Dernières commandes</h2>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs font-semibold text-electric hover:underline"
            >
              Tout voir
            </button>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-metal">
              Aucune commande pour l’instant.
            </p>
          ) : (
            <ul className="divide-y divide-white/5">
              {recent.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-electric">{order.code}</p>
                    <p className="truncate text-xs text-metal">
                      {new Date(order.created_at).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-white/5 bg-gradient-to-br from-electric/20 to-panel p-5 sm:p-6 lg:col-span-2">
          <TrendingUp size={24} className="text-electric" />
          <h2 className="mt-3 font-display text-lg font-bold">Gérer la boutique</h2>
          <p className="mt-1.5 text-sm text-metal">
            Mets à jour les prix, ajoute des photos ou change le numéro WhatsApp : tout est en
            ligne immédiatement, sans redéploiement.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              onClick={() => onNavigate('products')}
              className="rounded-full bg-electric px-4 py-2.5 text-sm font-semibold text-white hover:bg-electric/90"
            >
              Gérer les produits
            </button>
            <button
              onClick={() => onNavigate('settings')}
              className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/5"
            >
              Réglages WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
