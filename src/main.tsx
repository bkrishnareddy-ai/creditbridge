import { createRoot } from 'react-dom/client'
import { useEffect } from 'react'
import { createBrowserRouter, Link, Navigate, Outlet, RouterProvider, useLocation } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/dm-sans'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './styles.css'
import './journey.css'
import './refinement.css'
import './editorial.css'
import './product.css'
import './workspace-design.css'
import './experience-refinements.css'
import './hardcover.css'
import './mobile.css'
import { Landing } from './Landing'
import { PresentationSpotlight } from './PresentationSpotlight'
import { WorkspaceProvider } from './store'

function Frame() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null
    if (target) { target.scrollIntoView({ block: 'start' }); return }
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [pathname, hash])
  return <><a className="skip-link" href="#main-content">Skip to content</a><Outlet /></>
}

const entry = () => import('./Entry')
const workspace = () => import('./Workspace')
const passports = () => import('./PassportPage')
const router = createBrowserRouter([{ element: <Frame />, hydrateFallbackElement: <div className="route-loading" role="status">Opening CreditBridge</div>, children: [
  { path: '/', element: <Landing /> },
  { path: '/start', lazy: async () => ({ Component: (await entry()).Entry }) },
  { path: '/sign-in', element: <Navigate to="/start" replace /> },
  { path: '/app', lazy: async () => ({ Component: (await workspace()).WorkspaceLayout }), children: [
    { index: true, lazy: async () => ({ Component: (await workspace()).Home }) },
    { path: 'identity', element: <Navigate to="/app/credit" replace /> },
    { path: 'credit', lazy: async () => ({ Component: (await import('./Credit')).Credit }) },
    { path: 'issue', element: <Navigate to="/app/credit#assessment" replace /> },
    { path: 'passport', lazy: async () => ({ Component: (await passports()).PassportPage }) },
    { path: 'profile', lazy: async () => ({ Component: (await workspace()).ProfilePage }) },
    { path: 'notifications', element: <Navigate to="/app" replace /> },
    { path: 'history', element: <Navigate to="/app/credit" replace /> },
    { path: 'insights', element: <Navigate to="/app/credit#assessment" replace /> },
  ] },
  { path: '*', element: <main id="main-content" className="public-width not-found"><h1 tabIndex={-1}>Page not found</h1>
    <Link className="button primary" to="/">Back to CreditBridge</Link></main> },
] }])

createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user">
  <WorkspaceProvider><RouterProvider router={router} /></WorkspaceProvider>
  <PresentationSpotlight />
</MotionConfig>)
