import { useState, type ReactNode } from 'react'
import { Database, KeyRound, Rocket, Copy, Check, ExternalLink } from 'lucide-react'
import { Button } from './ui'

function generateSecret(): string {
  const bytes = new Uint8Array(48)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function SecretGenerator() {
  const [secret, setSecret] = useState('')
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* presse-papiers indisponible */
    }
  }

  return (
    <div className="mt-3">
      {secret ? (
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-2">
          <code className="flex-1 overflow-x-auto whitespace-nowrap px-2 py-1 text-[11px] text-emerald-300">
            {secret}
          </code>
          <button
            onClick={copy}
            className="shrink-0 rounded-lg bg-white/10 p-2 hover:bg-white/20"
            aria-label="Copier"
          >
            {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
          </button>
        </div>
      ) : (
        <Button variant="subtle" onClick={() => setSecret(generateSecret())}>
          <KeyRound size={16} /> Générer une clé AUTH_SECRET
        </Button>
      )}
    </div>
  )
}

function Step({
  index,
  icon,
  title,
  children,
}: {
  index: number
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric/15 text-electric">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-widest text-electric">
          Étape {index}
        </p>
        <h3 className="font-display text-lg font-bold">{title}</h3>
        <div className="mt-1.5 space-y-2 text-sm leading-relaxed text-metal">{children}</div>
      </div>
    </div>
  )
}

export default function ConfigGuide() {
  return (
    <div className="min-h-screen bg-ink px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-bold">
            VOLT<span className="text-electric">.</span> Admin
          </h1>
          <p className="mt-3 text-sm text-metal">
            Le tableau de bord est prêt. Une dernière configuration relie le site à ta base Neon
            (une seule fois, ~5 minutes).
          </p>
        </div>

        <div className="space-y-8 rounded-3xl border border-white/10 bg-panel p-6 sm:p-8">
          <Step index={1} icon={<Database size={20} />} title="Créer les tables dans Neon">
            <p>
              Ouvre la console Neon, sélectionne ton projet, puis le{' '}
              <strong className="text-white">SQL Editor</strong>.
            </p>
            <p>
              Copie-colle le contenu du fichier{' '}
              <code className="rounded bg-black/40 px-1.5 py-0.5 text-[12px] text-electric">
                volt-v3/volt/db/schema.sql
              </code>{' '}
              du dépôt GitHub, puis clique sur <strong className="text-white">Run</strong>. Le
              script crée les tables et importe les 13 produits actuels.
            </p>
            <a
              href="https://console.neon.tech"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-electric hover:underline"
            >
              Ouvrir console.neon.tech <ExternalLink size={14} />
            </a>
          </Step>

          <Step index={2} icon={<KeyRound size={20} />} title="Ajouter les variables sur Vercel">
            <p>
              Dans Vercel → projet <strong className="text-white">eug</strong> →{' '}
              <strong className="text-white">Settings → Environment Variables</strong>, ajoute :
            </p>
            <ul className="space-y-2">
              <li className="rounded-xl border border-white/10 bg-black/30 p-3">
                <code className="text-[12px] font-bold text-white">DATABASE_URL</code>
                <p className="mt-1 text-[13px]">
                  Ta chaîne de connexion Neon (bouton <strong>Connect</strong> sur Neon, copie la
                  chaîne <code className="text-electric">postgresql://…</code>).
                </p>
              </li>
              <li className="rounded-xl border border-white/10 bg-black/30 p-3">
                <code className="text-[12px] font-bold text-white">AUTH_SECRET</code>
                <p className="mt-1 text-[13px]">
                  Une chaîne secrète aléatoire (au moins 32 caractères).
                </p>
                <SecretGenerator />
              </li>
            </ul>
          </Step>

          <Step index={3} icon={<Rocket size={20} />} title="Redéployer et revenir ici">
            <p>
              Dans Vercel → <strong className="text-white">Deployments</strong> → le dernier
              déploiement → menu <strong className="text-white">⋯ → Redeploy</strong>.
            </p>
            <p>
              Une fois le déploiement terminé, recharge cette page : elle proposera alors de{' '}
              <strong className="text-white">créer le compte administrateur</strong> (email + mot de
              passe).
            </p>
          </Step>
        </div>

        <p className="mt-6 text-center text-xs text-metal/70">
          Besoin d’aide ? Envoie une capture de chaque écran à ton développeur.
        </p>
      </div>
    </div>
  )
}
