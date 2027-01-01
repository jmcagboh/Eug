import type { Product } from '../data/products'
import type { CartItem } from '../store/cart'
import type { DeliveryZone } from './types'

/** Prix unitaire à jour depuis le catalogue (secours : prix instantané du panier). */
export function unitPrice(
  itemId: string,
  fallback: number | null,
  products: Product[]
): number | null {
  const product = products.find((p) => p.id === itemId)
  return product ? product.price : fallback
}

export function hasUnpricedItems(items: CartItem[], products: Product[]): boolean {
  return items.some((i) => unitPrice(i.id, i.price, products) === null)
}

/** Sous-total des lignes dont le prix est connu (les lignes à prix null comptent 0). */
export function subtotal(items: CartItem[], products: Product[]): number {
  return items.reduce((sum, i) => {
    const price = unitPrice(i.id, i.price, products)
    return sum + (price ?? 0) * i.quantity
  }, 0)
}

/** Frais de livraison effectifs après application du seuil de gratuité. */
export function deliveryFeeFor(
  zone: DeliveryZone | undefined | null,
  itemsSubtotal: number,
  freeThreshold?: number | null
): number | null {
  if (!zone) return null
  let fee = zone.fee
  if (
    fee !== null &&
    fee > 0 &&
    typeof freeThreshold === 'number' &&
    freeThreshold > 0 &&
    itemsSubtotal >= freeThreshold
  ) {
    fee = 0
  }
  return fee
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}
