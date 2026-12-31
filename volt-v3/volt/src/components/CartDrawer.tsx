import { useState } from 'react'
import { useCart } from '../store/cart'
import { useCatalog } from '../store/catalog'
import { formatPrice } from '../data/products'
import { api } from '../lib/api'
import { X, Trash2, Minus, Plus, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

type Props = {
  open: boolean
  onClose: () => void
}

export default function CartDrawer({ open, onClose }: Props) {
  const { items, updateQty, remove, clear } = useCart()
  const products = useCatalog((s) => s.products)
  const settings = useCatalog((s) => s.settings)
  const [sending, setSending] = useState(false)

  // Prix toujours à jour depuis le catalogue (le panier garde un prix instantané).
  const unitPrice = (itemId: string, fallback: number | null): number | null => {
    const product = products.find((p) => p.id === itemId)
    return product ? product.price : fallback
  }

  const lineTotal = (itemId: string, fallback: number | null, qty: number) => {
    const price = unitPrice(itemId, fallback)
    return price === null ? null : price * qty
  }

  const hasUnpriced = items.some((i) => unitPrice(i.id, i.price) === null)
  const totalAmount = items.reduce((sum, i) => {
    const line = lineTotal(i.id, i.price, i.quantity)
    return sum + (line ?? 0)
  }, 0)

  const buildMessage = (orderCode?: string) => {
    const lines = items.map((i) => {
      const line = lineTotal(i.id, i.price, i.quantity)
      return `• ${i.name} (${i.color}) x${i.quantity} — ${formatPrice(line)}`
    })
    const header = orderCode
      ? [`Commande ${orderCode}`, 'Bonjour Volt, je souhaite commander :']
      : ['Bonjour Volt, je souhaite commander :']
    return [
      ...header,
      ...lines,
      '',
      hasUnpriced
        ? 'Merci de me confirmer les prix.'
        : `Total : ${formatPrice(totalAmount, settings.currency)}`,
      '',
      'Nom : ',
      'Adresse : ',
    ].join('\n')
  }

  const checkout = async () => {
    if (items.length === 0 || sending) return
    setSending(true)

    // On ouvre l'onglet WhatsApp tout de suite (geste utilisateur),
    // puis on enregistre la commande en base et on finalise le lien.
    const popup = window.open('about:blank', '_blank')

    let code: string | undefined
    try {
      const order = await api.createOrder({
        items: items.map((i) => ({
          productId: i.id,
          name: i.name,
          color: i.color,
          qty: i.quantity,
          unitPrice: unitPrice(i.id, i.price),
        })),
        total: hasUnpriced ? null : totalAmount,
        message: buildMessage(),
      })
      code = order.code
    } catch {
      // Base non configurée : la commande part quand même sur WhatsApp.
    }

    const url = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
      buildMessage(code)
    )}`

    if (popup) {
      popup.location.href = url
    } else {
      window.open(url, '_blank', 'noopener,noreferrer')
    }

    setSending(false)
    clear()
    onClose()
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
              {items.map((i) => {
                const line = lineTotal(i.id, i.price, i.quantity)
                return (
                  <div
                    key={i.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-panel border border-white/5"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{i.name}</p>
                      <p className="text-xs text-metal">{i.color}</p>
                      <p className="text-sm text-electric mt-1">{formatPrice(line)}</p>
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
                <span className="text-metal text-sm">Total</span>
                <span className="font-display font-bold text-2xl">
                  {hasUnpriced ? 'À confirmer' : formatPrice(totalAmount, settings.currency)}
                </span>
              </div>
              <button
                type="button"
                onClick={checkout}
                disabled={items.length === 0 || sending}
                className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold transition-colors ${
                  items.length === 0
                    ? 'bg-white/10 text-metal cursor-not-allowed'
                    : 'bg-electric text-white hover:bg-white hover:text-ink'
                }`}
              >
                {sending && <Loader2 size={18} className="animate-spin" />}
                {sending ? 'Préparation…' : 'Commander sur WhatsApp'}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
