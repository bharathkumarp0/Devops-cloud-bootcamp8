import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Lightweight routing (no router dependency): /demo and /profile are separate, lazy-loaded pages.
const DemoPage = lazy(() => import('./components/DemoPage'))
const ProfilePage = lazy(() => import('./components/ProfilePage'))
const AdminPage = lazy(() => import('./components/AdminPage'))
const path = window.location.pathname.replace(/\/+$/, '')
const Loading = <p className="p-8 text-center text-muted" role="status">Loading…</p>

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {path === '/demo' ? <Suspense fallback={Loading}><DemoPage /></Suspense>
      : path === '/profile' ? <Suspense fallback={Loading}><ProfilePage /></Suspense>
      : path === '/admin' ? <Suspense fallback={Loading}><AdminPage /></Suspense>
      : <App />}
  </StrictMode>
)
