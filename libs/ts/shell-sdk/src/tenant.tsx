import type { CmpApi, Organisation, Project, RegionId, Resource, Role, User } from '@tatv/api-clients';
import { createContext, useContext } from 'react';
import type { RemoteModule } from './contract';
import type { ShellServices } from './services';

/**
 * What the tenant portal's shell provides to every tenant remote: the signed-in user, the current
 * organisation, project and region, and the API. In production the API client talks to the session
 * gateway on the same origin (tokens never reach the browser); in demo mode it is the in-browser mock.
 */
export interface TenantShellContext extends ShellServices {
  api: CmpApi;
  user?: User;
  organisations: Organisation[];
  projects: Project[];
  organisation?: Organisation;
  project?: Project;
  region: RegionId;
  setRegion: (r: RegionId) => void;
  /** Tenant owner or admin in the current organisation. */
  isAdmin: boolean;
  /** Whether the user holds a role in the current organisation; "admin" means tenant owner or admin. */
  can: (permission: Role | 'admin') => boolean;
  signOut: () => void;
  selectOrganisation: (id: string) => void;
  selectProject: (id: string) => void;
}

const TenantShellCtx = createContext<TenantShellContext | undefined>(undefined);

/** Used by the tenant shell (and test-utils) only. */
export const TenantShellProvider = TenantShellCtx.Provider;

export function useTenantShell(): TenantShellContext {
  const ctx = useContext(TenantShellCtx);
  if (!ctx) throw new Error('useTenantShell must be used inside the tenant shell (TenantShellProvider).');
  return ctx;
}

/** A tenant portal remote. */
export interface TenantRemoteModule extends RemoteModule<TenantShellContext> {
  /**
   * The page for a resource this remote owns, or undefined. The shell resolves permalinks (/r/:id),
   * which other remotes use to link to a resource without knowing which remote shows it.
   */
  resourcePath?: (resource: Resource) => string | undefined;
}

/** Declares a tenant remote's module (identity function, for type checking). */
export const defineTenantRemote = (module: TenantRemoteModule): TenantRemoteModule => module;

/** Link to any resource, wherever it is shown. */
export const resourcePermalink = (id: string) => `/r/${id}`;
