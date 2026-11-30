/**
 * Shell-only runtime shared by the tenant portal and operator console shells: loads remotes from the
 * environment's remote manifest, isolates each one in an error boundary, and assembles navigation and
 * routes from their modules. Remotes never import this library.
 */
export { buildNav, buildRoutes, type NavEntry, type NavSection } from './assemble';
export { PageUnavailable, RemotesLoading } from './fallbacks';
export { checkRemoteModule, loadRemotes, type FailedRemote, type LoadOptions, type LoadResult, type LoadedRemote } from './load-remotes';
export { RemoteBoundary } from './RemoteBoundary';
export { RemotesProvider, useRemotes, type RemotesState } from './RemotesProvider';
export { RemoteLoadAlert, Toasts, createFlags, telemetry, useToasts } from './services';
