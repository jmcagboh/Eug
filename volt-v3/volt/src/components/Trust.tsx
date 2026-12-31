import { ShieldCheck, Truck, Headphones, Eye } from 'lucide-react'

const items = [
  { icon: ShieldCheck, title: 'Produits disponibles', desc: 'Photos réelles des appareils.' },
  { icon: Truck, title: 'Livraison au Togo', desc: 'Selon les zones desservies.' },
  { icon: Headphones, title: 'Assistance client', desc: 'Réponse rapide via WhatsApp.' },
  { icon: Eye, title: 'Transparence', desc: 'Infos reprises des étiquettes.' },
]

export default function Trust() {
  return (
    <section className="py-20 bg-panel/50 border-y border-white/5">
      <div className="max-w-7xl mx-auto px-5 md:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
        {items.map((it) => (
          <div key={it.title} className="flex flex-col items-start gap-2">
            <it.icon className="text-electric" size={24} />
            <h3 className="font-display font-semibold text-white text-sm md:text-base">
              {it.title}
            </h3>
            <p className="text-xs md:text-sm text-metal">{it.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}