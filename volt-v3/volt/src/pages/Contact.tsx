import { MessageCircle } from 'lucide-react'
import { useCatalog } from '../store/catalog'

export default function Contact() {
  const whatsappNumber = useCatalog((s) => s.settings.whatsappNumber)

  return (
    <section className="max-w-2xl mx-auto px-5 pt-32 pb-24">
      <h1 className="font-display font-bold text-4xl">Contact</h1>
      <p className="mt-6 text-metal">Écrivez-nous directement sur WhatsApp.</p>
      <a
        href={`https://wa.me/${whatsappNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-electric font-semibold hover:bg-electric/90 transition-colors"
      >
        <MessageCircle size={19} />
        Ouvrir WhatsApp
      </a>
    </section>
  )
}
