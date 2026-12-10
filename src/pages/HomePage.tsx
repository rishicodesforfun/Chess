import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useImport } from '../state/ImportContext'

const Landing = lazy(() => import('../features/onboarding/OnboardingPage').then(m => ({ default: m.OnboardingPage })))
const Hub = lazy(() => import('../features/hub/HubPage').then(m => ({ default: m.HubPage })))

export function HomePage() {
  const { imported } = useImport()
  const [params] = useSearchParams()
  return <Suspense fallback={<section aria-busy="true"><h1>Home</h1><p>Opening your workspace…</p></section>}>{imported && params.get('import') !== '1' ? <Hub /> : <Landing />}</Suspense>
}
