import { useEffect, type ReactNode } from 'react'
import { X, Loader2 } from 'lucide-react'

export const inputClass =
  'w-full rounded-xl bg-black/30 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-metal/60 outline-none focus:border-electric focus:ring-1 focus:ring-electric/40 transition'

export const labelClass = 'block text-xs font-semibold uppercase tracking-wider text-metal mb-1.5'

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-metal/70">{hint}</span>}
    </label>
  )
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'danger' | 'subtle'
}) {
  const styles: Record<string, string> = {
    primary: 'bg-electric text-white hover:bg-electric/90',
    ghost: 'border border-white/15 text-white hover:bg-white/5',
    danger: 'bg-red-500/90 text-white hover:bg-red-500',
    subtle: 'bg-white/5 text-white hover:bg-white/10',
  }
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-metal">
      <Loader2 size={28} className="animate-spin text-electric" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative w-full ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'
        } max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-white/10 bg-panel p-5 sm:p-7 shadow-2xl`}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-full p-2 text-metal hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const STATUS_STYLES: Record<string, string> = {
  nouvelle: 'bg-blue-500/15 text-blue-300 border-blue-400/20',
  confirmee: 'bg-amber-500/15 text-amber-300 border-amber-400/20',
  en_preparation: 'bg-purple-500/15 text-purple-300 border-purple-400/20',
  en_livraison: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/20',
  livree: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/20',
  annulee: 'bg-red-500/15 text-red-300 border-red-400/20',
}

const STATUS_LABELS: Record<string, string> = {
  nouvelle: 'En attente',
  confirmee: 'Confirmée',
  en_preparation: 'En préparation',
  en_livraison: 'En livraison',
  livree: 'Livrée',
  annulee: 'Annulée',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        STATUS_STYLES[status] ?? 'bg-white/10 text-metal border-white/15'
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}

export const STATUS_OPTIONS = [
  { value: 'nouvelle', label: 'Nouvelle' },
  { value: 'confirmee', label: 'Confirmée' },
  { value: 'en_preparation', label: 'En préparation' },
  { value: 'en_livraison', label: 'En livraison' },
  { value: 'livree', label: 'Livrée' },
  { value: 'annulee', label: 'Annulée' },
]
