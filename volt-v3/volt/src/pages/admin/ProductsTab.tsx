import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react'
import type { Product } from '../../data/products'
import { api } from '../../lib/api'
import { useCatalog } from '../../store/catalog'
import { formatPrice } from '../../data/products'
import { Button, Spinner } from './ui'
import ProductModal from './ProductModal'

function StockBadge({ stock, threshold }: { stock?: number | null; threshold?: number | null }) {
  if (stock === null || stock === undefined) {
    return (
      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-metal/60">
        stock non suivi
      </span>
    )
  }
  if (stock <= 0) {
    return (
      <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
        Rupture
      </span>
    )
  }
  const limit = threshold ?? 3
  if (stock <= limit) {
    return (
      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
        Plus que {stock}
      </span>
    )
  }
  return (
    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
      {stock} en stock
    </span>
  )
}

export default function ProductsTab() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const refreshCatalog = () => useCatalog.getState().load(true)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.adminProducts()
      setProducts(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) =>
      [p.name, p.color, p.capacity, p.power, p.cables].filter(Boolean).join(' ').toLowerCase().includes(q)
    )
  }, [products, query])

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (product: Product) => {
    setEditing(product)
    setModalOpen(true)
  }

  const remove = async (product: Product) => {
    const confirmed = window.confirm(
      `Supprimer définitivement « ${product.name} » ? Cette action est irréversible.`
    )
    if (!confirmed) return
    setDeletingId(product.id)
    try {
      await api.deleteProduct(product.id)
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      await refreshCatalog()
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Suppression impossible.')
    } finally {
      setDeletingId(null)
    }
  }

  const toggleActive = async (product: Product) => {
    setTogglingId(product.id)
    try {
      const updated = await api.updateProduct(product.id, { active: !product.active })
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, ...updated } : p)))
      await refreshCatalog()
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Mise à jour impossible.')
    } finally {
      setTogglingId(null)
    }
  }

  if (loading) return <Spinner label="Chargement des produits…" />

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-metal" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit…"
            className="w-full rounded-full border border-white/10 bg-black/30 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-electric"
          />
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} /> Ajouter un produit
        </Button>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-white/15 py-16 text-center">
          <Package size={36} className="text-metal/60" />
          <p className="text-sm text-metal">
            {query ? 'Aucun produit ne correspond à la recherche.' : 'Aucun produit pour le moment.'}
          </p>
          {!query && (
            <Button onClick={openCreate}>
              <Plus size={16} /> Créer le premier produit
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((product) => (
            <div
              key={product.id}
              className={`flex items-center gap-3 sm:gap-4 rounded-2xl border border-white/5 bg-panel p-3 ${
                product.active === false ? 'opacity-55' : ''
              }`}
            >
              <div className="h-16 w-14 sm:h-20 sm:w-16 shrink-0 overflow-hidden rounded-xl bg-black/40">
                {product.photos[0] ? (
                  <img
                    src={product.photos[0]}
                    alt={product.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-metal/50">
                    <Package size={20} />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-sm sm:text-base">{product.name}</p>
                <p className="truncate text-xs text-metal">
                  {[product.color, product.capacity, product.power].filter(Boolean).join(' · ')}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="text-sm font-semibold text-electric">{formatPrice(product.price)}</p>
                  <StockBadge stock={product.stock} threshold={product.lowStockThreshold} />
                </div>
              </div>

              <label className="hidden sm:flex items-center gap-2 text-xs text-metal cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={product.active !== false}
                  disabled={togglingId === product.id}
                  onChange={() => toggleActive(product)}
                  className="h-4 w-4 accent-[#3478F6]"
                />
                En ligne
              </label>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  onClick={() => toggleActive(product)}
                  disabled={togglingId === product.id}
                  className="sm:hidden rounded-lg bg-white/5 p-2 text-metal hover:bg-white/10"
                  aria-label="Basculer la visibilité"
                  title={product.active === false ? 'Activer' : 'Désactiver'}
                >
                  <span
                    className={`block h-2.5 w-2.5 rounded-full ${
                      product.active === false ? 'bg-metal/50' : 'bg-emerald-400'
                    }`}
                  />
                </button>
                <button
                  onClick={() => openEdit(product)}
                  className="rounded-lg bg-white/5 p-2 text-metal hover:bg-electric hover:text-white transition-colors"
                  aria-label="Modifier"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => remove(product)}
                  disabled={deletingId === product.id}
                  className="rounded-lg bg-white/5 p-2 text-metal hover:bg-red-500/80 hover:text-white transition-colors disabled:opacity-50"
                  aria-label="Supprimer"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProductModal
        open={modalOpen}
        product={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          load()
          refreshCatalog()
        }}
      />
    </div>
  )
}
