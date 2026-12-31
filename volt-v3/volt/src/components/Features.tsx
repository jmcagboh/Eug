import { motion } from 'framer-motion'
import { BatteryCharging, Cable, Monitor, Smartphone } from 'lucide-react'

const features = [
  {
    icon: BatteryCharging,
    title: 'Grande capacité',
    desc: 'Des modèles jusqu’à 20 000 mAh selon l’étiquette.',
  },
  {
    icon: Cable,
    title: 'Connecteurs intégrés',
    desc: 'Sur plusieurs modèles, les câbles sont rangés au dos.',
  },
  {
    icon: Monitor,
    title: 'Afficheur de charge',
    desc: 'Sur plusieurs modèles, le niveau de charge est visible.',
  },
  {
    icon: Smartphone,
    title: 'Format portable',
    desc: 'Compact, léger, il vous suit partout.',
  },
]

export default function Features() {
  return (
    <section id="produit" className="relative py-24 md:py-32 bg-ink">
      <div className="max-w-7xl mx-auto px-5 md:px-8">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 80 }}
          className="font-display font-bold text-white text-4xl md:text-6xl leading-tight max-w-3xl"
        >
          UNE ÉNERGIE QUI VOUS SUIT <span className="text-electric">PARTOUT.</span>
        </motion.h2>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, type: 'spring', stiffness: 80 }}
              className="p-6 rounded-2xl bg-panel border border-white/5 hover:border-electric/40 transition-colors"
            >
              <f.icon className="text-electric" size={28} />
              <h3 className="mt-4 font-display font-semibold text-lg text-white">
                {f.title}
              </h3>
              <p className="mt-2 text-sm text-metal">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}