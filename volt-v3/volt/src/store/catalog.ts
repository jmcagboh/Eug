import { create } from 'zustand'
import {
  PRODUCTS,
  WHATSAPP_NUMBER,
  CURRENCY,
  type Product,
} from '../data/products'
import { api } from '../lib/api'
import type { SiteSettings } from '../lib/types'

type CatalogStatus = 'loading' | 'api' | 'fallback'

type CatalogState = {
  products: Product[]
  settings: SiteSettings
  status: CatalogStatus
  loaded: boolean
  load: (force?: boolean) => Promise<void>
  setProducts: (products: Product[]) => void
  setSettings: (settings: SiteSettings) => void
}

export const useCatalog = create<CatalogState>((set, get) => ({
  products: PRODUCTS,
  settings: { whatsappNumber: WHATSAPP_NUMBER, currency: CURRENCY },
  status: 'loading',
  loaded: false,

  load: async (force = false) => {
    if (get().loaded && !force) return
    try {
      const [products, settings] = await Promise.all([
        api.products(),
        api.settings(),
      ])
      if (Array.isArray(products) && products.length > 0) {
        set({ products, settings, status: 'api', loaded: true })
      } else {
        // Base vide (schéma non seedé) : on garde le catalogue de secours.
        set({ status: 'fallback', loaded: true })
      }
    } catch {
      // API indisponible (base non configurée, déploiement en cours…) :
      // le site public reste entièrement fonctionnel avec les données statiques.
      set({ status: 'fallback', loaded: true })
    }
  },

  setProducts: (products) => set({ products, status: 'api' }),
  setSettings: (settings) => set({ settings }),
}))
