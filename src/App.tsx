import { PlaceholderPage } from './pages/PlaceholderPage'
import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { routes, routeList } from './config/routes'
import { copy } from './content/copy'
import { AppShell } from './components/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ActiveUserProvider } from './state/ActiveUserContext'
import { SettingsProvider } from './state/SettingsContext'
import { ToastProvider } from './state/ToastContext'

const OnboardingPage = lazy(() =>
  import('./features/onboarding/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
)
const ProgressPage = lazy(() =>
  import('./features/progress/ProgressPage').then((m) => ({ default: m.ProgressPage })),
)
const PlayPage = lazy(() =>
  import('./features/play/PlayPage').then((m) => ({ default: m.PlayPage })),
)
const StatsPage = lazy(() =>
  import('./features/stats/StatsPage').then((m) => ({ default: m.StatsPage })),
)
const VersionsPage = lazy(() =>
  import('./features/versions/VersionsPage').then((m) => ({ default: m.VersionsPage })),
)
const ReviewPage = lazy(() =>
  import('./features/review/ReviewPage').then((m) => ({ default: m.ReviewPage })),
)
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const AboutPage = lazy(() =>
  import('./features/about/AboutPage').then((m) => ({ default: m.AboutPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)

function RouteFallback() {
  return (
    <div className="card" aria-busy="true">
      <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{copy.App.loadingView}</p>
    </div>
  )
}

export function App() {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <ToastProvider>
          <ActiveUserProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route element={<AppShell />}>
                    <Route path={routes.home.path} element={<OnboardingPage />} />
                    <Route path={routes.progress.path} element={<ProgressPage />} />
                    <Route path={routes.play.path} element={<PlayPage />} />
                    <Route path={routes.stats.path} element={<StatsPage />} />
                    <Route path={routes.versions.path} element={<VersionsPage />} />
                    <Route path={routes.review.path} element={<ReviewPage />} />
                    <Route path={routes.settings.path} element={<SettingsPage />} />
                    <Route path={routes.about.path} element={<AboutPage />} />
                    {routeList
                      .filter((route) => route.status === 'placeholder')
                      .map((route) => (
                        <Route key={route.path} path={route.path} element={<PlaceholderPage />} />
                      ))}
                    {[routes.facts, routes.openings, routes.losses, routes.blunders].map(
                      (route) => (
                        <Route key={route.path} path={route.path} element={<StatsPage />} />
                      ),
                    )}
                    {[routes.past, routes.update, routes.compare].map((route) => (
                      <Route key={route.path} path={route.path} element={<VersionsPage />} />
                    ))}
                    <Route path={routes.notFound.path} element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ActiveUserProvider>
        </ToastProvider>
      </SettingsProvider>
    </ErrorBoundary>
  )
}
