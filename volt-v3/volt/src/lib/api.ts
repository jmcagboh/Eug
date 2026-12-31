import type { Product } from '../data/products'
import type { AdminUser, Health, Order, OrderStatus, SiteSettings } from './types'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20_000)
  try {
    const res = await fetch(path, { ...options, headers, signal: controller.signal })
    const isJson = res.headers.get('content-type')?.includes('application/json')
    const data = isJson ? await res.json() : null
    if (!res.ok) {
      throw new Error((data && data.error) || `Erreur ${res.status}`)
    }
    return data as T
  } finally {
    clearTimeout(timeout)
  }
}

export type ProductPayload = Omit<Product, 'id'> & { id?: string }

export const api = {
  // Public
  health: () => request<Health>('/api/health'),
  products: () => request<Product[]>('/api/products'),
  settings: () => request<SiteSettings>('/api/settings'),
  createOrder: (payload: {
    items: unknown[]
    total: number | null
    message?: string
  }) =>
    request<{ id: string; code: string; status: string }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Auth admin
  setupStatus: () => request<{ needsSetup: boolean }>('/api/auth/setup'),
  setup: (email: string, password: string) =>
    request<{ user: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () => request<{ user: AdminUser }>('/api/auth/me'),

  // Produits (admin)
  adminProducts: () => request<Product[]>('/api/products?all=1'),
  createProduct: (payload: ProductPayload) =>
    request<Product>('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id: string, payload: Partial<ProductPayload>) =>
    request<Product>(`/api/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: string) =>
    request<{ deleted: boolean }>(`/api/products/${id}`, { method: 'DELETE' }),

  // Images (admin)
  uploadImage: (dataBase64: string, contentType: string) =>
    request<{ id: string; url: string }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({ dataBase64, contentType }),
    }),

  // Commandes (admin)
  adminOrders: () => request<Order[]>('/api/orders'),
  setOrderStatus: (id: string, status: OrderStatus) =>
    request<{ id: string; code: string; status: OrderStatus }>(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Réglages (admin)
  updateSettings: (settings: SiteSettings) =>
    request<SiteSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
}
