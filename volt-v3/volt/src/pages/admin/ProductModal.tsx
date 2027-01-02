import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, Link2, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Product } from '../../data/products'
import { api } from '../../lib/api'
import { compressImage } from '../../lib/image'
import { Button, Field, Modal, inputClass } from './ui'

type FormState = {
  name: string
  slug: string
  color: string
  price: string
  priceOnRequest: boolean
  capacity: string
  power: string
  cables: string
  sortOrder: string
  stock: string
  lowStock: string
  active: boolean
}

const EMPTY: FormState = {
  name: '',
  slug: '',
  color: '',
  price: '',
  priceOnRequest: true,
  capacity: '',
  power: '',
  cables: '',
  sortOrder: '0',
  stock: '',
  lowStock: '3',
  active: true,
}

export default function ProductModal({
  open,
  product,
  onClose,
  onSaved,
}: {
  open: boolean
  product: Product | null
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<FormState>(EMPTY)
  const [photos, setPhotos] = useState<string[]>([])
  const [urlInput, setUrlInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (product) {
      setForm({
        name: product.name ?? '',
        slug: product.slug ?? '',
        color: product.color ?? '',
        price: product.price === null || product.price === undefined ? '' : String(product.price),
        priceOnRequest: product.price === null || product.price === undefined,
        capacity: product.capacity ?? '',
        power: product.power ?? '',
        cables: product.cables ?? '',
        sortOrder: String(product.sortOrder ?? 0),
        stock: product.stock === null || product.stock === undefined ? '' : String(product.stock),
        lowStock: String(product.lowStockThreshold ?? 3),
        active: product.active !== false,
      })
      setPhotos(product.photos ?? [])
    } else {
      setForm(EMPTY)
      setPhotos([])
    }
  }, [open, product])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setError(null)
    setUploading(true)
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/')) continue
      try {
        const compressed = await compressImage(file)
        const { url } = await api.uploadImage(compressed.dataBase64, compressed.contentType)
        setPhotos((prev) => [...prev, url])
      } catch (e) {
        setError(e instanceof Error ? e.message : "Échec de l'upload d'une image.")
      }
    }
    setUploading(false)
    if (fileInput.current) fileInput.current.value = ''
  }

  const addUrl = () => {
    const url = urlInput.trim()
    if (!url) return
    setPhotos((prev) => [...prev, url])
    setUrlInput('')
  }

  const movePhoto = (index: number, direction: -1 | 1) => {
    setPhotos((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const save = async () => {
    if (!form.name.trim()) {
      setError('Le nom du produit est obligatoire.')
      return
    }
    setSaving(true)
    setError(null)
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      color: form.color.trim(),
      price: form.priceOnRequest || form.price === '' ? null : Number(form.price),
      capacity: form.capacity.trim() || null,
      power: form.power.trim() || null,
      cables: form.cables.trim() || null,
      sortOrder: Number(form.sortOrder) || 0,
      stock: form.stock.trim() === '' ? null : Math.max(0, Math.round(Number(form.stock) || 0)),
      lowStockThreshold: Math.max(0, Math.round(Number(form.lowStock) || 0)),
      active: form.active,
      photos,
    }
    try {
      if (product) {
        await api.updateProduct(product.id, payload)
      } else {
        await api.createProduct(payload)
      }
      onSaved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? 'Modifier le produit' : 'Nouveau produit'}
      wide
    >
      <div className="space-y-5">
        {error && (
          <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nom du produit *">
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Ex. Compacte 20 W"
              />
            </Field>
          </div>

          <Field label="Couleur / variante">
            <input
              className={inputClass}
              value={form.color}
              onChange={(e) => set('color', e.target.value)}
              placeholder="Ex. Bleu ciel"
            />
          </Field>

          <Field label="Prix (FCFA)" hint="Coche « Prix sur demande » si le prix n'est pas affiché.">
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={500}
                disabled={form.priceOnRequest}
                className={`${inputClass} disabled:opacity-40`}
                value={form.price}
                onChange={(e) => set('price', e.target.value)}
                placeholder="Ex. 15000"
              />
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-metal cursor-pointer">
              <input
                type="checkbox"
                checked={form.priceOnRequest}
                onChange={(e) => set('priceOnRequest', e.target.checked)}
                className="h-4 w-4 accent-[#3478F6]"
              />
              Prix sur demande
            </label>
          </Field>

          <Field label="Capacité">
            <input
              className={inputClass}
              value={form.capacity}
              onChange={(e) => set('capacity', e.target.value)}
              placeholder="Ex. 10 000 mAh"
            />
          </Field>

          <Field label="Puissance">
            <input
              className={inputClass}
              value={form.power}
              onChange={(e) => set('power', e.target.value)}
              placeholder="Ex. 20 W / 22,5 W"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Câbles / connectiques">
              <input
                className={inputClass}
                value={form.cables}
                onChange={(e) => set('cables', e.target.value)}
                placeholder="Ex. USB, Lightning, USB-C, Micro-USB"
              />
            </Field>
          </div>

          <Field label="Ordre d'affichage" hint="Les petits nombres apparaissent en premier.">
            <input
              type="number"
              className={inputClass}
              value={form.sortOrder}
              onChange={(e) => set('sortOrder', e.target.value)}
            />
          </Field>

          <Field label="Adresse (slug)" hint="Laisser vide pour générer automatiquement.">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(e) => set('slug', e.target.value)}
              placeholder="compacte-20w"
            />
          </Field>

          <Field
            label="Stock restant"
            hint="Quantité de modèles disponibles. Laisser vide = stock non suivi / illimité."
          >
            <input
              type="number"
              min={0}
              className={inputClass}
              value={form.stock}
              onChange={(e) => set('stock', e.target.value)}
              placeholder="Ex. 12"
            />
          </Field>

          <Field label="Alerte stock bas à" hint="Prévenir quand il reste ce nombre ou moins.">
            <input
              type="number"
              min={0}
              className={inputClass}
              value={form.lowStock}
              onChange={(e) => set('lowStock', e.target.value)}
              placeholder="3"
            />
          </Field>

          <label className="flex items-center gap-2 text-sm text-metal cursor-pointer sm:col-span-2">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => set('active', e.target.checked)}
              className="h-4 w-4 accent-[#3478F6]"
            />
            Produit visible sur la boutique
          </label>
        </div>

        {/* Photos */}
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-metal mb-2">
            Photos ({photos.length})
          </span>

          {photos.length > 0 && (
            <div className="mb-3 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {photos.map((photo, index) => (
                <div
                  key={`${photo}-${index}`}
                  className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-white/10 bg-black/30"
                >
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/80 to-transparent p-1.5">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => movePhoto(index, -1)}
                        disabled={index === 0}
                        className="rounded-md bg-white/15 p-1 hover:bg-white/30 disabled:opacity-30"
                        aria-label="Photo précédente"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhoto(index, 1)}
                        disabled={index === photos.length - 1}
                        className="rounded-md bg-white/15 p-1 hover:bg-white/30 disabled:opacity-30"
                        aria-label="Photo suivante"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== index))}
                      className="rounded-md bg-red-500/70 p-1 hover:bg-red-500"
                      aria-label="Supprimer la photo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {index === 0 && (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-electric px-2 py-0.5 text-[10px] font-bold">
                      Principale
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
            >
              {uploading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <ImagePlus size={16} />
              )}
              {uploading ? 'Compression / envoi…' : 'Ajouter des photos'}
            </Button>
            <div className="flex flex-1 gap-2">
              <input
                className={inputClass}
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
                placeholder="…ou coller une URL d'image"
              />
              <Button type="button" variant="subtle" onClick={addUrl} aria-label="Ajouter l'URL">
                <Link2 size={16} />
              </Button>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-metal/70">
            Les photos sont compressées automatiquement avant l’envoi. La première photo est la
            photo principale.
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button onClick={save} disabled={saving || uploading}>
            {saving && <Loader2 size={16} className="animate-spin" />}
            {product ? 'Enregistrer' : 'Créer le produit'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
