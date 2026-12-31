import { useCart } from '../store/cart'
import { WHATSAPP_NUMBER, formatPrice } from '../data/products'
import { X, Trash2, Minus, Plus } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

type Props = {
  open: boolean
  onClose: () => void
}

export default function CartDrawer({ open, onClose }: Props) {
  const { items, updateQty, remove, total } = useCart()

  const buildWhatsAppLink = () => {
    const lines = items.map(
      (i) =>
        `• ${i.name} (${i.color}) x${i.quantity} — ${formatPrice(
          i.price === null ? null : i.price * i.quantity
        )}`
    )
    const unpriced = items.some((i) => i.price === null)
    const message = [
      'Bonjour Volt, je souhaite commander :',
      ...lines,
      '',
      unpriced ? 'Merci de me confirmer les prix.' : `Total : ${formatPrice(total())}`,
      '',
      'Nom : ',
      'Adresse : ',
    ].join('\n')
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
  }

  return (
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
              {items.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-panel border border-white/5"
                >
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{i.name}</p>
                    <p className="text-xs text-metal">{i.color}</p>
                    <p className="text-sm text-electric mt-1">
                      {formatPrice(i.price === null ? null : i.price * i.quantity)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQty(i.id, i.quantity - 1)}
                      className="p-1 rounded-full bg-white/5 hover:bg-white/10"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center text-sm">{i.quantity}</span>
                    <button
                      onClick={() => updateQty(i.id, i.quantity + 1)}
                      className="p-1 rounded-full bg-white/5 hover:bg-white/10"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      onClick={() => remove(i.id)}
                      className="p-1 rounded-full bg-white/5 hover:bg-red-500/20 text-red-400 ml-2"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-5 border-t border-white/10 space-y-4">
              <div className="flex justify-between items-baseline">
                <span className="text-metal text-sm">Total</span>
                <span className="font-display font-bold text-2xl">
                  {items.some((i) => i.price === null) ? 'À confirmer' : formatPrice(total())}
                </span>
              </div>
              <a
                href={buildWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={items.length === 0}
                className={`block text-center px-6 py-3 rounded-full font-semibold transition-colors ${
                  items.length === 0
                    ? 'bg-white/10 text-metal pointer-events-none'
                    : 'bg-electric text-white hover:bg-white hover:text-ink'
                }`}
              >
                Commander sur WhatsApp
              </a>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
