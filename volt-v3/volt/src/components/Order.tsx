import { useState } from 'react'
import { type Product, formatPrice } from '../data/products'
import { useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'

function ProductCard({ product }: { product: Product }) {
  const [photo, setPhoto] = useState(0)
  const add = useCart((s) => s.add)
  const quantity = useCart(
    (s) => s.items.find((i) => i.id === product.id)?.quantity ?? 0
  )
  const several = product.photos.length > 1

  return (
    <article className="flex flex-col rounded-2xl bg-panel border border-white/5 overflow-hidden">
      <button
        type="button"
        onClick={() => setPhoto((p) => (p + 1) % product.photos.length)}
        disabled={!several}
        className="relative block aspect-[4/5] w-full"
        aria-label={several ? `Voir une autre photo : ${product.name}` : product.name}
      >
        {product.photos[photo] ? (
          <img
            src={product.photos[photo]}
            alt={`${product.name}, ${product.color}`}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-metal text-xs">
            Photo à venir
          </div>
        )}
        {several && (
          <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-1 text-[10px]">
            {photo + 1}/{product.photos.length}
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
        <h3 className="font-display font-semibold text-sm md:text-base">{product.name}</h3>
        <p className="text-xs text-metal">
          {[product.color, product.capacity, product.power].filter(Boolean).join(' · ')}
        </p>
        {product.cables && <p className="text-xs text-metal">Câbles : {product.cables}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <p className="font-semibold text-electric">{formatPrice(product.price)}</p>
          {product.stock === 0 ? (
            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
              Épuisé
            </span>
          ) : product.stock != null && product.stock <= (product.lowStockThreshold ?? 3) ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              Plus que {product.stock}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          disabled={product.stock === 0}
          onClick={() =>
            add({ id: product.id, name: product.name, color: product.color, price: product.price })
          }
          className="mt-2 rounded-full bg-electric py-2 text-sm font-semibold transition-colors hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-metal"
        >
          {product.stock === 0
            ? 'Épuisé'
            : quantity
              ? `Ajouter (${quantity} au panier)`
              : 'Ajouter au panier'}
        </button>
      </div>
    </article>
  )
}

export default function Order() {
  const products = useCatalog((s) => s.products)

  return (
    <section id="commander" className="py-24 bg-ink">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <h2 className="font-display font-bold text-3xl md:text-4xl">Nos modèles</h2>
        <p className="mt-2 text-sm text-metal">
          Capacités et puissances reprises des étiquettes. Touchez une photo pour voir le dos.
        </p>
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
