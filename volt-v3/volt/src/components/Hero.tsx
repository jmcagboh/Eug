import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import PowerBank3D from './PowerBank3D'
import { COLORS } from '../data/products'

export default function Hero() {
  const [color, setColor] = useState(COLORS[0].hex)
  const [progress, setProgress] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => {
      if (!ref.current) return
      const rect = ref.current.getBoundingClientRect()
      const h = rect.height
      const p = Math.min(1, Math.max(0, -rect.top / h))
      setProgress(p)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <section
      ref={ref}
      className="relative min-h-[100svh] w-full overflow-hidden bg-ink"
    >
      {/* Fond dégradé subtil */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#171B22_0%,_#080A0D_70%)]" />

      {/* Halo bleu */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-electric/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Scène 3D */}
      <div className="absolute inset-0 md:left-1/3 opacity-20 md:opacity-100">
        <PowerBank3D color={color} scrollProgress={progress} />
      </div>

      {/* Contenu */}
      <div className="relative z-10 max-w-7xl mx-auto px-5 md:px-8 pt-28 md:pt-32 pb-16 min-h-[100svh] flex flex-col justify-center">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 100 }}
          className="text-electric text-sm md:text-base font-semibold tracking-widest uppercase mb-4"
        >
          Power Bank · Togo
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 80 }}
          className="font-display font-bold text-white text-[13vw] md:text-[7vw] lg:text-[6vw] leading-[0.9] tracking-tight max-w-3xl"
        >
          NE RESTE PLUS
          <br />
          JAMAIS À <span className="text-electric">PLAT.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, type: 'spring', stiffness: 100 }}
          className="mt-6 text-metal max-w-md text-base md:text-lg"
        >
          Des batteries externes pour garder vos appareils alimentés au Togo.
        </motion.p>


        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, type: 'spring', stiffness: 100 }}
          className="mt-8 flex flex-col sm:flex-row gap-3"
        >
          <a
            href="#produit"
            className="px-6 py-3 rounded-full border border-white/20 text-white font-semibold hover:bg-white/5 transition-colors text-center"
          >
            Découvrir le produit
          </a>
          <a
            href="#commander"
            className="px-6 py-3 rounded-full bg-electric text-white font-semibold hover:bg-white hover:text-ink transition-colors text-center"
          >
            Commander maintenant
          </a>
        </motion.div>

        {/* Configurateur de couleurs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, type: 'spring', stiffness: 100 }}
          className="mt-10 flex items-center gap-3"
        >
          <span className="text-xs text-metal uppercase tracking-wider">
            Couleur
          </span>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c.id}
                onClick={() => setColor(c.hex)}
                className={`w-8 h-8 rounded-full border-2 transition-all ${
                  color === c.hex
                    ? 'border-electric scale-110'
                    : 'border-white/20'
                }`}
                style={{ backgroundColor: c.hex }}
                aria-label={c.name}
                title={c.name}
              />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Indicateur de scroll */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-metal text-xs flex flex-col items-center gap-2 animate-bounce">
        <span>Scroll</span>
        <div className="w-px h-6 bg-metal/40" />
      </div>
    </section>
  )
}