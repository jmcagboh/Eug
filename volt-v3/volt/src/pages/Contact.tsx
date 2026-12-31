import { WHATSAPP_NUMBER } from '../data/products'

export default function Contact() {
  return (
    <section className="max-w-2xl mx-auto px-5 pt-32 pb-24">
      <h1 className="font-display font-bold text-4xl">Contact</h1>
      <p className="mt-6 text-metal">Écrivez-nous directement sur WhatsApp.</p>
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block mt-6 px-6 py-3 rounded-full bg-electric font-semibold"
      >
        Ouvrir WhatsApp
      </a>
    </section>
  )
}
