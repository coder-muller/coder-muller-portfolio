import '@/lib/zod-jitless'
import './server'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  RouterProvider,
} from '@tanstack/react-router'
import '@workspace/ui/globals.css'
import { CalendarPage } from '@/components/calendar/calendar-page'
import { AppProviders } from '@/components/providers/app-providers'
import { AppShell } from '@/components/shell/app-shell'
import { ThemeProvider } from '@/components/theme-provider'
import { getActiveSpaceId, getSession } from '@/lib/auth/session'
import { parseCalendarSearch } from '@/lib/calendar/search'
import { resolveSpaceGate } from '@/lib/spaces/gate'
import { useSpaceChangedRefresh } from '@/lib/spaces/refresh'
import { setBelievedSpaceId } from '@/lib/spaces/space-header'
import { startDemo } from './demo'

// As mesmas rotas do app, com os mesmos nomes; as que não são o calendário
// (configurações, conta) voltam para ele.
const root = createRootRoute({ component: Outlet })
const elsewhere = createRoute({
  getParentRoute: () => root,
  path: '$',
  beforeLoad: () => {
    throw redirect({ to: '/calendar' as never })
  },
})
const authed = createRoute({
  getParentRoute: () => root,
  id: '_authed',
  beforeLoad: async () => {
    const { session } = await resolveSpaceGate((await getSession())!)
    setBelievedSpaceId(getActiveSpaceId(session))
    return { session }
  },
  component: function Authed() {
    useSpaceChangedRefresh()
    return <Outlet />
  },
})
const shell = createRoute({ getParentRoute: () => authed, id: '_shell', component: AppShell })
const calendar = createRoute({
  getParentRoute: () => shell,
  path: 'calendar',
  validateSearch: (search: Record<string, unknown>) => parseCalendarSearch(search),
  component: CalendarPage,
})

const router = createRouter({
  routeTree: root.addChildren([elsewhere, authed.addChildren([shell.addChildren([calendar])])]),
  history: createMemoryHistory({ initialEntries: ['/calendar'] }),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </ThemeProvider>
  </StrictMode>,
)

// avisa a moldura quando a primeira tela está de pé
const seen = new MutationObserver(() => {
  if (!document.querySelector('main')) return
  seen.disconnect()
  // não um quadro de animação: o Safari os suspende enquanto a página está invisível
  setTimeout(() => parent.postMessage('calendar-ready', location.origin), 50)
  startDemo()
})
seen.observe(document.getElementById('root')!, { childList: true, subtree: true })
