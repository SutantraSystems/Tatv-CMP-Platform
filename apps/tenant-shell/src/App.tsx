import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PageUnavailable, RemoteLoadAlert, RemotesLoading, RemotesProvider, buildRoutes, telemetry, useRemotes } from '@tatv/shell-runtime';
import type { TenantRemoteModule } from '@tatv/shell-sdk';
import { useMemo } from 'react';
import { HashRouter, Navigate, useLocation, useRoutes, type RouteObject } from 'react-router-dom';
import { AppLayout } from './layout/AppLayout';
import { ResourcePermalink } from './pages/ResourcePermalink';
import { Search } from './pages/Search';
import { SignIn } from './pages/SignIn';
import { SessionProvider, useSession } from './session';

/** The one QueryClient for the shell and all remotes (architecture §5.3). Live updates come from the API, not focus. */
const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });

function Routed() {
  const { user, can } = useSession();
  const remotes = useRemotes<TenantRemoteModule>();
  const { pathname } = useLocation();
  const routes = useMemo<RouteObject[]>(
    () => [
      ...buildRoutes(
        remotes.loaded.map((r) => r.module),
        (p) => can(p as Parameters<typeof can>[0]),
        <Navigate to="/" replace />,
        pathname,
      ),
      { path: '/search', element: <Search /> },
      { path: '/r/:id', element: <ResourcePermalink /> },
      {
        path: '*',
        element: remotes.status === 'loading' ? <RemotesLoading /> : remotes.failed.length || pathname === '/' ? <PageUnavailable /> : <Navigate to="/" replace />,
      },
    ],
    [remotes, can, pathname],
  );
  const element = useRoutes(routes);
  if (!user) return <SignIn />;
  return (
    <AppLayout>
      <RemoteLoadAlert failed={remotes.failed} />
      {element}
    </AppLayout>
  );
}

export function App() {
  return (
    // HashRouter keeps the portal working from any static host, including the composed demo build.
    <HashRouter>
      <QueryClientProvider client={queryClient}>
        <RemotesProvider manifestUrl="remotes.json" telemetry={telemetry}>
          <SessionProvider>
            <Routed />
          </SessionProvider>
        </RemotesProvider>
      </QueryClientProvider>
    </HashRouter>
  );
}
