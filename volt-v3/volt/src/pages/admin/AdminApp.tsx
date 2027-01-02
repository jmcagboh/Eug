import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Settings,
  LogOut,
  ExternalLink,
  Loader2,
  Truck,
  ShieldCheck,
  Bike,
} from 'lucide-react'
import { api } from '../../lib/api'
import type { AdminUser } from '../../lib/types'
import Login from './Login'
import ConfigGuide from './ConfigGuide'
import DashboardTab from './DashboardTab'
import ProductsTab from './ProductsTab'
import OrdersTab from './OrdersTab'
import DeliveryTab from './DeliveryTab'
import DriversTab from './DriversTab'
import SecurityTab from './SecurityTab'
import SettingsTab from './SettingsTab'

type Tab = 'dashboard' | 'products' | 'orders' | 'delivery' | 'drivers' | 'settings' | 'security'
type Gate = 'checking' | 'config' | 'setup' | 'login' | 'ready'

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={18} /> },
  { id: 'products', label: 'Produits', icon: <Package size={18} /> },
  { id: 'orders', label: 'Commandes', icon: <ClipboardList size={18} /> },
  { id: 'delivery', label: 'Zones', icon: <Truck size={18} /> },
  { id: 'drivers', label: 'Livreurs', icon: <Bike size={18} /> },
  { id: 'settings', label: 'Réglages', icon: <Settings size={18} /> },
  { id: 'security', label: 'Accès', icon: <ShieldCheck size={18} /> },
]

export default function AdminApp() {
  const [gate, setGate] = useState<Gate>('checking')
  const [user, setUser] = useState<AdminUser | null>(null)
  const [tab, setTab] = useState<Tab>('dashboard')
  const [loggingOut, setLoggingOut] = useState(false)

  const bootstrap = useCallback(async () => {
    // 1) La base est-elle configurée ?
    let dbReady = false
    try {
      const health = await api.health()
      dbReady = health.db
    } catch {
      dbReady = false
    }
    if (!dbReady) {
      setGate('config')
      return
    }

    // 2) Un admin existe-t-il ?
    try {
      const setup = await api.setupStatus()
      if (setup.needsSetup) {
        setGate('setup')
        return
      }
    } catch {
      // Si le endpoint setup échoue, on tente quand même la session.
    }

    // 3) Session existante ?
    try {
      const me = await api.me()
      setUser(me.user)
      setGate('ready')
    } catch {
      setGate('login')
    }
  }, [])

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  const handleAuthSuccess = useCallback(async () => {
    try {
      const me = await api.me()
      setUser(me.user)
    } catch {
      /* le cookie est posé, le prochain bootstrap suffira */
    }
    setGate('ready')
  }, [])

  const logout = async () => {
    setLoggingOut(true)
    try {
      await api.logout()
    } catch {
      /* même en cas d'erreur réseau, on bascule sur l'écran de connexion */
    }
    setUser(null)
    setLoggingOut(false)
    setGate('login')
  }

  if (gate === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <Loader2 size={30} className="animate-spin text-electric" />
      </div>
    )
  }

  if (gate === 'config') return <ConfigGuide />
  if (gate === 'setup') return <Login needsSetup onSuccess={handleAuthSuccess} />
  if (gate === 'login') return <Login needsSetup={false} onSuccess={handleAuthSuccess} />

  return (
    <div className="min-h-screen bg-ink">
      {/* Barre latérale desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/5 bg-panel/60 backdrop-blur-xl lg:flex">
        <div className="px-6 py-6">
          <a href="/admin" className="font-display text-2xl font-bold tracking-tight">
            VOLT<span className="text-electric">.</span>
            <span className="ml-2 align-middle text-[10px] font-semibold uppercase tracking-widest text-metal">
              Admin
            </span>
          </a>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-electric text-white'
                  : 'text-metal hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="space-y-1 border-t border-white/5 p-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-metal hover:bg-white/5 hover:text-white"
          >
            <ExternalLink size={18} /> Voir le site
          </a>
          <button
            onClick={logout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-metal hover:bg-red-500/15 hover:text-red-300 disabled:opacity-50"
          >
            {loggingOut ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />}
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Barre supérieure mobile */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/85 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-display text-xl font-bold">
            VOLT<span className="text-electric">.</span>
            <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-widest text-metal">
              Admin
            </span>
          </span>
          <div className="flex items-center gap-1">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg p-2 text-metal hover:bg-white/10"
              aria-label="Voir le site"
            >
              <ExternalLink size={18} />
            </a>
            <button
              onClick={logout}
              className="rounded-lg p-2 text-metal hover:bg-red-500/15 hover:text-red-300"
              aria-label="Déconnexion"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === item.id ? 'bg-electric text-white' : 'bg-white/5 text-metal'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Contenu */}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
          <div className="mb-6 hidden lg:block">
            <h1 className="font-display text-2xl font-bold">
              {TABS.find((t) => t.id === tab)?.label}
            </h1>
            {user && <p className="mt-1 text-xs text-metal">Connecté en tant que {user.email}</p>}
          </div>

          {tab === 'dashboard' && <DashboardTab onNavigate={setTab} />}
          {tab === 'products' && <ProductsTab />}
          {tab === 'orders' && <OrdersTab />}
          {tab === 'delivery' && <DeliveryTab />}
          {tab === 'drivers' && <DriversTab />}
          {tab === 'settings' && <SettingsTab />}
          {tab === 'security' && (
            <SecurityTab
              currentAdminId={user?.id}
              currentEmail={user?.email}
              onEmailChanged={(email) => setUser((u) => (u ? { ...u, email } : u))}
            />
          )}
        </div>
      </main>
    </div>
  )
}
