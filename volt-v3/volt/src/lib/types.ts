import type { Product } from '../data/products'

export type { Product }

export type DeliveryZone = {
  id: string
  code?: string | null
  name: string
  /** Frais en FCFA ; null = tarif à confirmer */
  fee: number | null
  sortOrder?: number
  active?: boolean
}

export type SiteSettings = {
  whatsappNumber: string
  currency: string
  freeDeliveryThreshold?: number | null
  deliveryZones?: DeliveryZone[]
}

export type OrderItem = {
  productId?: string | null
  name: string
  color?: string | null
  qty: number
  unitPrice?: number | null
}

export type OrderStatus =
  | 'nouvelle'
  | 'confirmee'
  | 'en_preparation'
  | 'livree'
  | 'annulee'

export type Order = {
  id: string
  code: string
  items: OrderItem[]
  total: number | null
  customer_name?: string | null
  customer_phone?: string | null
  customer_address?: string | null
  city?: string | null
  delivery_zone_id?: string | null
  delivery_zone_name?: string | null
  delivery_fee?: number | null
  latitude?: number | null
  longitude?: number | null
  delivery_note?: string | null
  message?: string | null
  status: OrderStatus
  created_at: string
}

export type Health = {
  ok: boolean
  db: boolean
  configured: boolean
  time: string
}

export type AdminUser = { id: string; email: string }

export type AdminAccount = {
  id: string
  email: string
  createdAt: string
}
