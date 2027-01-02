import type { Product } from '../data/products'
import type {
  AdminAccount,
  AdminUser,
  DeliveryZone,
  Driver,
  DriverOrder,
  Health,
  Order,
  OrderStatus,
  SiteSettings,
} from './types'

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
  createOrder: (payload: Record<string, unknown>) =>
    request<{ id: string; code: string; status: string }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Zones de livraison
  deliveryZones: () => request<DeliveryZone[]>('/api/delivery-zones'),
  adminDeliveryZones: () => request<DeliveryZone[]>('/api/delivery-zones?all=1'),
  createDeliveryZone: (payload: Partial<DeliveryZone>) =>
    request<DeliveryZone>('/api/delivery-zones', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateDeliveryZone: (id: string, payload: Partial<DeliveryZone>) =>
    request<DeliveryZone>(`/api/delivery-zones/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteDeliveryZone: (id: string) =>
    request<{ deleted: boolean }>(`/api/delivery-zones/${id}`, { method: 'DELETE' }),

  // Comptes administrateurs
  adminAccounts: () => request<AdminAccount[]>('/api/admins'),
  addAdmin: (email: string, password: string) =>
    request<AdminAccount>('/api/admins', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  removeAdmin: (id: string) =>
    request<{ deleted: boolean }>(`/api/admins/${id}`, { method: 'DELETE' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  changeEmail: (email: string, password: string) =>
    request<{ user: AdminUser }>('/api/auth/change-email', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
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
    request<{ id: string; code: string; status: OrderStatus; stock_deducted?: boolean }>(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteOrder: (id: string) =>
    request<{ deleted: boolean }>(`/api/orders/${id}`, { method: 'DELETE' }),

  // Réglages (admin)
  updateSettings: (settings: Partial<SiteSettings>) =>
    request<SiteSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  // ── Livreurs (admin) ──
  adminDrivers: () => request<Driver[]>('/api/drivers'),
  createDriver: (payload: { name: string; phone: string; pin: string }) =>
    request<Driver>('/api/drivers', { method: 'POST', body: JSON.stringify(payload) }),
  updateDriver: (id: string, payload: Partial<{ name: string; phone: string; pin: string; active: boolean }>) =>
    request<Driver>(`/api/drivers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteDriver: (id: string) =>
    request<{ deleted: boolean }>(`/api/drivers/${id}`, { method: 'DELETE' }),
  assignOrder: (orderId: string, driverId: string | null) =>
    request<{ id: string; driver_id: string | null }>(`/api/orders/${orderId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ driverId }),
    }),

  // ── Espace livreur ──
  driverLogin: (phone: string, pin: string) =>
    request<{ driver: Driver }>('/api/driver/login', {
      method: 'POST',
      body: JSON.stringify({ phone, pin }),
    }),
  driverLogout: () =>
    request<{ loggedOut: boolean }>('/api/driver/logout', { method: 'POST' }),
  driverMe: () => request<{ driver: Driver }>('/api/driver/me'),
  driverOrders: () => request<DriverOrder[]>('/api/driver/orders'),
  driverSetOrderStatus: (id: string, status: 'en_livraison' | 'livree') =>
    request<{ id: string; code: string; status: OrderStatus }>(
      `/api/driver/orders/${id}/status`,
      { method: 'POST', body: JSON.stringify({ status }) }
    ),
}
