import { useState } from 'react'
import { useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'
import { formatPrice } from '../data/products'
import { X, Trash2, Minus, Plus, Truck } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import CheckoutModal from './CheckoutModal'
import { hasUnpricedItems, subtotal, unitPrice } from '../lib/pricing'

type Props = {
  open: boolean
  onClose: () => void
}

export default function CartDrawer({ open, onClose }: Props) {
  const { items, updateQty, remove } = useCart()
  const products = useCatalog((s) => s.products)
  const currency = useCatalog((s) => s.settings.currency)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const unpriced = hasUnpricedItems(items, products)
  const totalAmount = subtotal(items, products)

  return (
    <>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/60 z-50"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-ink border-l border-white/10 z-50 flex flex-col"
            >
              <div className="flex items-center justify-between p-5 border-b border-white/10">
                <h2 className="font-display font-bold text-xl">Panier</h2>
                <button onClick={onClose} aria-label="Fermer">
                  <X size={22} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {items.length === 0 && (
                  <p className="text-metal text-sm">Votre panier est vide.</p>
                )}
                {items.map((i) => {
                  const price = unitPrice(i.id, i.price, products)
                  const line = price === null ? null : price * i.quantity
                  return (
                    <div
                      key={i.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-panel border border-white/5"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{i.name}</p>
                        <p className="text-xs text-metal">{i.color}</p>
                        <p className="text-sm text-electric mt-1">{formatPrice(line, currency)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQty(i.id, i.quantity - 1)}
                          className="p-1 rounded-full bg-white/5 hover:bg-white/10"
                          aria-label="Diminuer la quantité"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-6 text-center text-sm">{i.quantity}</span>
                        <button
                          onClick={() => updateQty(i.id, i.quantity + 1)}
                          className="p-1 rounded-full bg-white/5 hover:bg-white/10"
                          aria-label="Augmenter la quantité"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          onClick={() => remove(i.id)}
                          className="p-1 rounded-full bg-white/5 hover:bg-red-500/20 text-red-400 ml-2"
                          aria-label="Retirer du panier"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="p-5 border-t border-white/10 space-y-4">
                <div className="flex justify-between items-baseline">
                  <span className="text-metal text-sm">Sous-total articles</span>
                  <span className="font-display font-bold text-2xl">
                    {unpriced ? 'À confirmer' : formatPrice(totalAmount, currency)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  disabled={items.length === 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold transition-colors bg-electric text-white hover:bg-white hover:text-ink disabled:bg-white/10 disabled:text-metal disabled:cursor-not-allowed"
                >
                  <Truck size={18} />
                  Passer la commande (livraison)
                </button>
                <p className="text-center text-[11px] text-metal/70">
                  Tu renseigneras la zone de livraison et ta position à l’étape suivante.
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onPlaced={() => {
          setCheckoutOpen(false)
          onClose()
        }}
      />
    </>
  )
}
