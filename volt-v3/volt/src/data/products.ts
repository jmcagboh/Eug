// ──────────────────────────────────────────────────────────────
// À COMPLÉTER : numéro WhatsApp, puis le prix de chaque modèle.
// price: null  → le site affiche « Prix sur demande ».
// capacity     → reprise de l'étiquette, non mesurée.
// ──────────────────────────────────────────────────────────────
import bleuFace from '../assets/bleu-face.jpg'
import bleuDos from '../assets/bleu-dos.jpg'
import mentheFace from '../assets/menthe-face.jpg'
import mentheDos from '../assets/menthe-dos.jpg'
import creme from '../assets/creme-20w.jpg'
import bamd from '../assets/bamd.jpg'
import blanc3 from '../assets/blanc-3.jpg'
import blanc4 from '../assets/blanc-4.jpg'
import noirFace from '../assets/noir-face.jpg'
import noirDos from '../assets/noir-dos.jpg'
import sunbio from '../assets/sunbio.jpg'
import imo from '../assets/imo.jpg'
import jusvict from '../assets/jusvict.jpg'
import lilasFace from '../assets/lilas-face.jpg'
import lilasDos from '../assets/lilas-dos.jpg'
import isido from '../assets/isido.jpg'
import xiaomiFace from '../assets/xiaomi-face.jpg'
import xiaomiDos from '../assets/xiaomi-dos.jpg'

export const WHATSAPP_NUMBER = '22898606917'
export const CURRENCY = 'FCFA'

export type Product = {
  id: string
  name: string
  color: string
  price: number | null
  capacity?: string
  power?: string
  cables?: string
  photos: string[]
}

const TROIS = 'Lightning, USB-C, Micro-USB'
const QUATRE = 'USB, Lightning, USB-C, Micro-USB'

export const PRODUCTS: Product[] = [
  { id: 'bleu-20w', name: 'Compacte 20 W', color: 'Bleu ciel', price: null, power: '20 W', cables: TROIS, photos: [bleuFace, bleuDos] },
  { id: 'menthe-20w', name: 'Afficheur 20 W', color: 'Menthe', price: null, power: '20 W', cables: TROIS, photos: [mentheFace, mentheDos] },
  { id: 'creme-20w', name: 'Carrée Fast Charging', color: 'Crème', price: null, power: '20 W', photos: [creme] },
  { id: 'bamd', name: 'BAMD 4 câbles', color: 'Crème clair', price: null, capacity: '10 000 mAh (37 Wh)', cables: QUATRE, photos: [bamd] },
  { id: 'blanc-3', name: 'Carrée 3 câbles', color: 'Blanc', price: null, capacity: '10 000 mAh', cables: 'USB, Lightning, Micro-USB', photos: [blanc3] },
  { id: 'blanc-4', name: 'Allongée 4 câbles', color: 'Blanc', price: null, capacity: '29 Wh (environ 7 800 mAh)', cables: QUATRE, photos: [blanc4] },
  { id: 'noir-4', name: 'Afficheur 4 câbles', color: 'Noir', price: null, cables: QUATRE, photos: [noirFace, noirDos] },
  { id: 'sunbio', name: 'Écran % (logo Sunbio)', color: 'Blanc et noir', price: null, photos: [sunbio] },
  { id: 'imo-225', name: 'IMO 22,5 W', color: 'Blanc', price: null, capacity: '10 000 mAh (6 000 mAh nominale)', power: '22,5 W', photos: [imo] },
  { id: 'jusvict', name: 'Écran % (logo JusVict)', color: 'Blanc et noir', price: null, power: '22,5 W', photos: [jusvict] },
  { id: 'lilas', name: 'Carrée grande capacité', color: 'Lilas', price: null, capacity: '20 000 mAh (74 Wh)', photos: [lilasFace, lilasDos] },
  { id: 'isido', name: 'Isido Charger', color: 'Noir', price: null, photos: [isido] },
  { id: 'xiaomi', name: 'Xiaomi', color: 'Bleu pâle', price: null, capacity: '10 000 mAh', photos: [xiaomiFace, xiaomiDos] },
]

export const formatPrice = (price: number | null) =>
  price === null ? 'Prix sur demande' : `${price.toLocaleString('fr-FR')} ${CURRENCY}`

// Couleurs du modèle 3D de la page d'accueil
export const COLORS = [
  { id: 'white', name: 'Blanc', hex: '#F5F5F7' },
  { id: 'black', name: 'Noir', hex: '#1A1A1A' },
  { id: 'blue', name: 'Bleu ciel', hex: '#B9D3EC' },
  { id: 'mint', name: 'Menthe', hex: '#BFE3E0' },
  { id: 'lilac', name: 'Lilas', hex: '#C9C0E0' },
]
