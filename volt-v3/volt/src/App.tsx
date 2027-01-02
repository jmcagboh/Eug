import { useEffect, lazy, Suspense } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Boutique from './pages/Boutique'
import About from './pages/About'
import Contact from './pages/Contact'
import { useCatalog } from './store/catalog'

// L'admin et l'espace livreur sont chargés à la demande (chunks séparés).
const AdminApp = lazy(() => import('./pages/admin/AdminApp'))
const DriverApp = lazy(() => import('./pages/driver/DriverApp'))

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-electric" />
    </div>
  )
}

function PublicSite() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/boutique" element={<Boutique />} />
          <Route path="/a-propos" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  const loadCatalog = useCatalog((s) => s.load)

  useEffect(() => {
    // Charge le catalogue depuis l'API/Neon ; bascule en données statiques sinon.
    loadCatalog()
  }, [loadCatalog])

  return (
    <Routes>
      {/* Espace administrateur : sa propre mise en page, sans navbar publique */}
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<AdminFallback />}>
            <AdminApp />
          </Suspense>
        }
      />
      {/* Espace livreur : page mobile autonome */}
      <Route
        path="/livreur/*"
        element={
          <Suspense fallback={<AdminFallback />}>
            <DriverApp />
          </Suspense>
        }
      />
      {/* Site public */}
      <Route path="/*" element={<PublicSite />} />
    </Routes>
  )
}
