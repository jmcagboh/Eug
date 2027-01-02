// ──────────────────────────────────────────────────────────────
//  Données de SECOURS (utilisées si l'API / la base Neon est
//  indisponible). La source de vérité en production est la base
//  Neon, gérée via le tableau de bord /admin.
//
//  Les images sont servies depuis /public/products (chemins
//  /products/xxx.jpg). Les nouvelles photos uploadées via l'admin
//  sont servies depuis /api/images/<uuid>.
// ──────────────────────────────────────────────────────────────

export const WHATSAPP_NUMBER = '22898606917'
export const CURRENCY = 'FCFA'

export type Product = {
  id: string
  slug?: string
  name: string
  color: string
  price: number | null
  capacity?: string | null
  power?: string | null
  cables?: string | null
  photos: string[]
  active?: boolean
  sortOrder?: number
  /** null / undefined = stock non suivi (illimité) */
  stock?: number | null
  lowStockThreshold?: number | null
}

const TROIS = 'Lightning, USB-C, Micro-USB'
const QUATRE = 'USB, Lightning, USB-C, Micro-USB'
const img = (file: string) => `/products/${file}`

export const PRODUCTS: Product[] = [
  { id: 'bleu-20w', name: 'Compacte 20 W', color: 'Bleu ciel', price: null, power: '20 W', cables: TROIS, photos: [img('bleu-face.jpg'), img('bleu-dos.jpg')] },
  { id: 'menthe-20w', name: 'Afficheur 20 W', color: 'Menthe', price: null, power: '20 W', cables: TROIS, photos: [img('menthe-face.jpg'), img('menthe-dos.jpg')] },
  { id: 'creme-20w', name: 'Carrée Fast Charging', color: 'Crème', price: null, power: '20 W', photos: [img('creme-20w.jpg')] },
  { id: 'bamd', name: 'BAMD 4 câbles', color: 'Crème clair', price: null, capacity: '10 000 mAh (37 Wh)', cables: QUATRE, photos: [img('bamd.jpg')] },
  { id: 'blanc-3', name: 'Carrée 3 câbles', color: 'Blanc', price: null, capacity: '10 000 mAh', cables: 'USB, Lightning, Micro-USB', photos: [img('blanc-3.jpg')] },
  { id: 'blanc-4', name: 'Allongée 4 câbles', color: 'Blanc', price: null, capacity: '29 Wh (environ 7 800 mAh)', cables: QUATRE, photos: [img('blanc-4.jpg')] },
  { id: 'noir-4', name: 'Afficheur 4 câbles', color: 'Noir', price: null, cables: QUATRE, photos: [img('noir-face.jpg'), img('noir-dos.jpg')] },
  { id: 'sunbio', name: 'Écran % (logo Sunbio)', color: 'Blanc et noir', price: null, photos: [img('sunbio.jpg')] },
  { id: 'imo-225', name: 'IMO 22,5 W', color: 'Blanc', price: null, capacity: '10 000 mAh (6 000 mAh nominale)', power: '22,5 W', photos: [img('imo.jpg')] },
  { id: 'jusvict', name: 'Écran % (logo JusVict)', color: 'Blanc et noir', price: null, power: '22,5 W', photos: [img('jusvict.jpg')] },
  { id: 'lilas', name: 'Carrée grande capacité', color: 'Lilas', price: null, capacity: '20 000 mAh (74 Wh)', photos: [img('lilas-face.jpg'), img('lilas-dos.jpg')] },
  { id: 'isido', name: 'Isido Charger', color: 'Noir', price: null, photos: [img('isido.jpg')] },
  { id: 'xiaomi', name: 'Xiaomi', color: 'Bleu pâle', price: null, capacity: '10 000 mAh', photos: [img('xiaomi-face.jpg'), img('xiaomi-dos.jpg')] },
]

export const formatPrice = (price: number | null | undefined, currency = CURRENCY) =>
  price === null || price === undefined
    ? 'Prix sur demande'
    : `${price.toLocaleString('fr-FR')} ${currency}`

// Couleurs du modèle 3D de la page d'accueil
export const COLORS = [
  { id: 'white', name: 'Blanc', hex: '#F5F5F7' },
  { id: 'black', name: 'Noir', hex: '#1A1A1A' },
  { id: 'blue', name: 'Bleu ciel', hex: '#B9D3EC' },
  { id: 'mint', name: 'Menthe', hex: '#BFE3E0' },
  { id: 'lilac', name: 'Lilas', hex: '#C9C0E0' },
]
