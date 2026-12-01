/**
 * @tatv/shell-sdk — the versioned contract between shells and remotes (architecture §5.3).
 * Shared at run time as a singleton: the shell provides it, so its React contexts are the same objects in
 * the shell and in every remote. Breaking changes need a new major version; remotes declare a compatible
 * range and the shell refuses remotes whose range does not include SDK_VERSION.
 */
import { version } from '../package.json';

/** The shell-sdk version this build provides. */
export const SDK_VERSION: string = version;

export { parseVersion, satisfies } from './compat';
export {
  REMOTE_EXPOSE,
  type NavGroup,
  type NavItem,
  type RemoteManifest,
  type RemoteManifestEntry,
  type RemoteModule,
  type RemoteRoute,
  type SearchProvider,
  type SearchResult,
  type Translations,
} from './contract';
export { createEventBus, type ShellEvents, type TypedEventBus } from './events';
export { lazyPage, withTimeout } from './lazy';
export { newIdempotencyKey, useLive } from './live';
export {
  OperatorShellProvider,
  defineOperatorRemote,
  useOperatorShell,
  type OperatorRemoteModule,
  type OperatorShellContext,
} from './operator';
export type { FeatureFlags, Notification, ShellServices, Telemetry } from './services';
export {
  TenantShellProvider,
  defineTenantRemote,
  resourcePermalink,
  useTenantShell,
  type TenantRemoteModule,
  type TenantShellContext,
} from './tenant';
