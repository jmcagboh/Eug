import { create } from 'zustand'
import {
  PRODUCTS,
  WHATSAPP_NUMBER,
  CURRENCY,
  type Product,
} from '../data/products'
import { api } from '../lib/api'
import type { DeliveryZone, SiteSettings } from '../lib/types'

// Zones de secours si l'API est indisponible (la base reste la source de vérité).
const DEFAULT_ZONES: DeliveryZone[] = [
  { id: 'pickup', code: 'pickup', name: 'Retrait en boutique', fee: 0, sortOrder: 10, active: true },
  { id: 'lome', code: 'lome', name: 'Livraison Lomé', fee: 1000, sortOrder: 20, active: true },
  { id: 'grand-lome', code: 'grand-lome', name: 'Livraison périphérie Lomé', fee: 2000, sortOrder: 30, active: true },
  { id: 'interieur', code: 'interieur', name: 'Intérieur du Togo (transport)', fee: null, sortOrder: 40, active: true },
]

type CatalogStatus = 'loading' | 'api' | 'fallback'

type CatalogState = {
  products: Product[]
  settings: SiteSettings
  status: CatalogStatus
  loaded: boolean
  load: (force?: boolean) => Promise<void>
  setProducts: (products: Product[]) => void
  setSettings: (settings: Partial<SiteSettings>) => void
}

export const useCatalog = create<CatalogState>((set, get) => ({
  products: PRODUCTS,
  settings: {
    whatsappNumber: WHATSAPP_NUMBER,
    currency: CURRENCY,
    freeDeliveryThreshold: null,
    deliveryZones: DEFAULT_ZONES,
  },
  status: 'loading',
  loaded: false,

  load: async (force = false) => {
    if (get().loaded && !force) return
    try {
      const [products, settings, zones] = await Promise.all([
        api.products(),
        api.settings(),
        api.deliveryZones().catch(() => DEFAULT_ZONES),
      ])
      if (Array.isArray(products) && products.length > 0) {
        set({
          products,
          settings: {
            ...settings,
            deliveryZones: Array.isArray(zones) && zones.length > 0 ? zones : DEFAULT_ZONES,
          },
          status: 'api',
          loaded: true,
        })
      } else {
        set({ status: 'fallback', loaded: true })
      }
    } catch {
      // API indisponible : le site public reste fonctionnel avec les données statiques.
      set({ status: 'fallback', loaded: true })
    }
  },

  setProducts: (products) => set({ products, status: 'api' }),
  setSettings: (settings) =>
    set((state) => ({ settings: { ...state.settings, ...settings } })),
}))
