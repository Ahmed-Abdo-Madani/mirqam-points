import { EmptyState, MqSearch, Skeleton } from '@mirqam/ui'
import { classifyPath } from '@mirqam-points/shared'
import { lazy, Suspense, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import PublicShell from './components/PublicShell.jsx'
import { useI18n } from './i18n/index.jsx'
import { NATIVE } from './lib/api.js'
import { PURCHASES_IN_APP } from './lib/platform.js'
import { useSession } from './lib/session.jsx'
import Auth from './pages/Auth.jsx'
import HqAdmin, { HqEntry } from './pages/HqAdmin.jsx'
import Landing from './pages/Landing.jsx'
// The prerendered public pages (src/prerender.jsx) load eagerly, like Landing: a lazy
// route would first commit the Suspense skeleton over their prerendered markup.
import DeleteAccount from './pages/public/DeleteAccount.jsx'
import Legal from './pages/public/Legal.jsx'

const Dashboard = lazy(() => import('./pages/app/Dashboard.jsx'))
const Cashier = lazy(() => import('./pages/app/Cashier.jsx'))
const Pager = lazy(() => import('./pages/app/Pager.jsx'))
const Members = lazy(() => import('./pages/app/Members.jsx'))
const MemberDetail = lazy(() => import('./pages/app/MemberDetail.jsx'))
const Programs = lazy(() => import('./pages/app/Programs.jsx'))
const Activity = lazy(() => import('./pages/app/Activity.jsx'))
const Campaigns = lazy(() => import('./pages/app/Campaigns.jsx'))
const Staff = lazy(() => import('./pages/app/Staff.jsx'))
const Design = import.meta.env.DEV ? lazy(() => import('./pages/Design.jsx')) : null
const GiftCards = lazy(() => import('./pages/app/GiftCards.jsx'))
const Billing = PURCHASES_IN_APP ? lazy(() => import('./pages/app/Billing.jsx')) : null
const Settings = lazy(() => import('./pages/app/Settings.jsx'))
const Preferences = lazy(() => import('./pages/app/Preferences.jsx'))
const PassPage = lazy(() => import('./pages/public/PassPage.jsx'))
const GiftPage = lazy(() => import('./pages/public/GiftPage.jsx'))
const JoinPage = lazy(() => import('./pages/public/JoinPage.jsx'))

function RequireAuth({ children, capability }) {
  const session = useSession()
  const location = useLocation()
  if (session.status === 'loading') return <Skeleton className="p-10" rows={2} />
  if (session.status === 'anon') return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (capability && !session.can(capability)) return <Navigate to="/app" replace />
  return children
}

function NotFound() {
  const { t } = useI18n()
  return (
    <PublicShell>
      <EmptyState
        icon={MqSearch}
        title={t('notFound.title')}
        desc={t('notFound.body')}
        action={
          <Link to="/" className="font-semibold text-accent">
            {t('notFound.home')}
          </Link>
        }
      />
    </PublicShell>
  )
}

/* The tab title follows the page: public pages keep the title the server
   rendered for them (packages/shared/src/seo.js), in the interface language. */
function RouteTitle() {
  const { pathname } = useLocation()
  const { t } = useI18n()
  useEffect(() => {
    const { page, status } = classifyPath(pathname)
    document.title = t(page ? `meta.pages.${page}.title` : status === 404 ? 'meta.notFound' : 'meta.title')
  }, [pathname, t])
  return null
}

export default function App() {
  return (
    <Suspense fallback={<Skeleton className="p-10" rows={2} />}>
      <RouteTitle />
      <Routes>
        <Route path="/hq-entry" element={<HqEntry />} />
        <Route path="/hq-admin" element={<HqAdmin />} />
        {/* The native app is the merchant console: it opens straight into it. */}
        <Route path="/" element={NATIVE ? <Navigate to="/app" replace /> : <Landing />} />
        <Route path="/pricing" element={NATIVE ? <Navigate to="/app" replace /> : <Landing pricingOnly />} />
        <Route path="/pricing/pager" element={NATIVE ? <Navigate to="/app" replace /> : <Landing pricingOnly />} />
        <Route path="/pricing/loyalty" element={NATIVE ? <Navigate to="/app" replace /> : <Landing pricingOnly="loyalty" />} />
        <Route path="/p/:token" element={<PassPage />} />
        <Route path="/gift/:token" element={<GiftPage />} />
        <Route path="/join/:slug/:programId" element={<JoinPage />} />
        <Route path="/privacy" element={<Legal doc="privacy" />} />
        <Route path="/terms" element={<Legal doc="terms" />} />
        <Route path="/support" element={<Legal doc="support" />} />
        {/* Public account-deletion page (Google Play). No sign-in, on the website and in the app. */}
        <Route path="/delete-account" element={<DeleteAccount />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        {/* Design-language review page: development builds only. */}
        {import.meta.env.DEV && <Route path="/design" element={<Design />} />}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route
            path="cashier"
            element={
              <RequireAuth capability="transact">
                <Cashier />
              </RequireAuth>
            }
          />
          <Route
            path="pager"
            element={
              <RequireAuth capability="transact">
                <Pager />
              </RequireAuth>
            }
          />
          <Route path="members" element={<Members />} />
          <Route path="members/:id" element={<MemberDetail />} />
          <Route path="programs" element={<Programs />} />
          <Route
            path="campaigns"
            element={
              <RequireAuth capability="manage">
                <Campaigns />
              </RequireAuth>
            }
          />
          <Route path="activity" element={<Activity />} />
          <Route path="gift-cards" element={<GiftCards />} />
          <Route path="settings" element={<Settings />} />
          <Route path="preferences" element={<Preferences />} />
          <Route
            path="billing"
            element={
              PURCHASES_IN_APP ? (
                <RequireAuth capability="owner">
                  <Billing />
                </RequireAuth>
              ) : (
                <Navigate to="/app" replace />
              )
            }
          />
          <Route
            path="staff"
            element={
              <RequireAuth capability="manage">
                <Staff />
              </RequireAuth>
            }
          />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
