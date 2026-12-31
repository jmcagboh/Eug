import { Link } from 'react-router-dom'
import { MessageCircle, Lock } from 'lucide-react'
import { useCatalog } from '../store/catalog'

export default function Footer() {
  const whatsappNumber = useCatalog((s) => s.settings.whatsappNumber)
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-white/5 bg-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <Link to="/" className="font-display text-2xl font-bold tracking-tight">
            VOLT<span className="text-electric">.</span>
          </Link>
          <p className="mt-2 max-w-xs text-sm text-metal">
            Batteries externes premium au Togo. Commande simple via WhatsApp, livraison rapide.
          </p>
        </div>

        <div className="flex flex-col gap-3 text-sm">
          <a
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-metal transition-colors hover:text-emerald-400"
          >
            <MessageCircle size={17} />
            Commander sur WhatsApp
          </a>
          <div className="flex items-center gap-4 text-metal">
            <Link to="/boutique" className="hover:text-white transition-colors">
              Boutique
            </Link>
            <Link to="/a-propos" className="hover:text-white transition-colors">
              À propos
            </Link>
            <Link to="/contact" className="hover:text-white transition-colors">
              Contact
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 text-metal/60 transition-colors hover:text-electric"
              aria-label="Espace administrateur"
            >
              <Lock size={13} />
              Admin
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/5 py-4 text-center text-[11px] text-metal/50">
        © {year} Volt Togo. Tous droits réservés.
      </div>
    </footer>
  )
}
