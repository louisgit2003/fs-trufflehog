
import { Component, lazy, Suspense, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { Loading, Shell } from './components/shared'
import { Entry, Setup } from './features/onboarding/entry'
import { backend } from './lib/workshop'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 1000, retry: 1 } } })
const Admin = lazy(() => import('./features/admin/admin').then((module) => ({ default: module.Admin })))
const workshop = () => import('./features/missions/workshop')
const WorkshopLayout = lazy(() => workshop().then((module) => ({ default: module.WorkshopLayout })))
const Dashboard = lazy(() => workshop().then((module) => ({ default: module.Dashboard })))
const MissionRoute = lazy(() => workshop().then((module) => ({ default: module.MissionRoute })))
const Completion = lazy(() => workshop().then((module) => ({ default: module.Completion })))

class AppBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, detail: ErrorInfo) { console.error('Anwendungsfehler', error.name, detail.componentStack) }
  render() {
    return this.state.failed ? <main className="page"><div className="panel padded stack"><h1>Anwendung konnte nicht geladen werden</h1>
      <p>Lade die Seite erneut, um zum Workshop zurückzukehren.</p><a href="/">Zur Startseite</a></div></main> : this.props.children
  }
}

function WorkshopRoutes() {
  const [actor, setActor] = useState<string | null | undefined>(() => backend ? undefined : null)
  useEffect(() => {
    let previous: string | null | undefined
    const subscription = backend?.auth.onAuthStateChange((_, session) => {
      const user = session?.user.id ?? null
      if (previous && previous !== user) queryClient.clear()
      previous = user
      setActor(user)
    }).data.subscription
    return () => subscription?.unsubscribe()
  }, [])
  const auth = actor === undefined ? 'loading' : actor === null ? 'guest' : 'signed-in'
  return <Suspense fallback={<Shell><Loading /></Shell>}><Routes>
    <Route path="/" element={<Entry signedIn={auth === 'signed-in'} />} />
    <Route path="/setup" element={<Setup />} />
    <Route path="/workshop/:id" element={<WorkshopLayout auth={auth} />}>
      <Route index element={<Dashboard />} />
      <Route path="mission/:missionId" element={<MissionRoute />} />
      <Route path="abschluss" element={<Completion />} />
    </Route>
    <Route path="/admin" element={<Admin auth={auth} userId={actor || ''} />} />
    <Route path="/admin/:id" element={<Admin auth={auth} userId={actor || ''} />} />
    <Route path="*" element={<Shell><div className="panel padded stack"><h1>Seite nicht gefunden</h1><Link to="/">Zur Startseite</Link></div></Shell>} />
  </Routes></Suspense>
}

export function App() {
  return <AppBoundary><QueryClientProvider client={queryClient}>
    <MotionConfig reducedMotion="user"><BrowserRouter><WorkshopRoutes /></BrowserRouter></MotionConfig>
  </QueryClientProvider></AppBoundary>
}

