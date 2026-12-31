import type { Product } from '../data/products'

export type { Product }

export type SiteSettings = {
  whatsappNumber: string
  currency: string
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
