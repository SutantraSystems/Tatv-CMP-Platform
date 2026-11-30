import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PageUnavailable, RemoteLoadAlert, RemotesLoading, RemotesProvider, buildRoutes, telemetry, useRemotes } from '@tatv/shell-runtime';
import type { OperatorRemoteModule } from '@tatv/shell-sdk';
import { useMemo } from 'react';
import { HashRouter, Navigate, useLocation, useRoutes, type RouteObject } from 'react-router-dom';
import { OpsLayout } from './layout/OpsLayout';
import { OpsSignIn } from './pages/SignIn';
import { OpsSessionProvider, useOpsSession } from './session';

/** The one QueryClient for the shell and all operator remotes. */
const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } });

function Routed() {
  const { op, can } = useOpsSession();
  const remotes = useRemotes<OperatorRemoteModule>();
  const { pathname } = useLocation();
  const routes = useMemo<RouteObject[]>(
    () => [
      // A page the operator's role may not open redirects to the overview, as before.
      ...buildRoutes(remotes.loaded.map((r) => r.module), can, <Navigate to="/" replace />, pathname),
      {
        path: '*',
        element: remotes.status === 'loading' ? <RemotesLoading /> : remotes.failed.length || pathname === '/' ? <PageUnavailable /> : <Navigate to="/" replace />,
      },
    ],
    [remotes, can, pathname],
  );
  const element = useRoutes(routes);
  if (!op) return <OpsSignIn />;
  return (
    <OpsLayout>
      <RemoteLoadAlert failed={remotes.failed} />
      {element}
    </OpsLayout>
  );
}

export function OpsApp() {
  return (
    <HashRouter>
      <QueryClientProvider client={queryClient}>
        <RemotesProvider manifestUrl="remotes.json" telemetry={telemetry}>
          <OpsSessionProvider>
            <Routed />
          </OpsSessionProvider>
        </RemotesProvider>
      </QueryClientProvider>
    </HashRouter>
  );
}
