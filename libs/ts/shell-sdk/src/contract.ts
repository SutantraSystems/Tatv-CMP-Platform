/**
 * The contract between a shell and its remotes (architecture §5.3).
 *
 * Every remote exposes one module, "./module", whose default export is a RemoteModule. The shell never
 * imports a remote's code: it reads the remote manifest, loads each remote's module at run time and calls
 * this contract. Remotes depend only on @tatv/shell-sdk and never import each other; they talk to other
 * remotes through the URL and typed events.
 */
import type { ComponentType, ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';

/** The name under which every remote exposes its RemoteModule. */
export const REMOTE_EXPOSE = './module';

/** A remote's strings per language; the shell registers them under the remote's id as the namespace. */
export type Translations = Partial<Record<string, Record<string, unknown>>>;

/** A collapsible section of the side navigation, shared by the items that name it. */
export interface NavGroup {
  id: string;
  /** Translation key in the remote's namespace (tenant portal) or plain text (operator console). */
  label: string;
  icon?: ReactNode;
}

export interface NavItem {
  id: string;
  /** Translation key in the remote's namespace (tenant portal) or plain text (operator console, English only). */
  label: string;
  path: string;
  /** Position in the side navigation across all remotes; lower comes first. */
  order: number;
  icon?: ReactNode;
  group?: NavGroup;
  /** Shown only when the shell's can(permission) is true. */
  permission?: string;
  /** Rendered after the label, for example a count of items waiting. Runs inside an error boundary. */
  Badge?: ComponentType;
}

/** A route mounted under the shell's router; remotes own their routes below their own path prefix. */
export type RemoteRoute = RouteObject & {
  /** When the shell's can(permission) is false, the shell redirects to the home page instead. */
  permission?: string;
};

export interface SearchResult {
  id: string;
  title: string;
  /** Where the result links to; plain text when omitted. */
  to?: string;
  description?: ReactNode;
  /** Shown at the end of the row, for example a status. */
  aside?: ReactNode;
  /** Position within its group when several providers contribute to it (lower first); unranked results keep provider order. */
  rank?: number;
}

/** Results for the shell's global search box. Providers with the same group share one result card. */
export interface SearchProvider<Ctx> {
  group: string;
  /** Card title, for example "Resources". */
  title: string;
  emptyText: string;
  /** Position of the group's card; lower comes first. */
  order: number;
  search: (query: string, ctx: Ctx) => Promise<SearchResult[]>;
}

/** The default export of every remote's "./module". */
export interface RemoteModule<Ctx = unknown> {
  /** The remote's id, equal to its entry in the remote manifest, for example "mfe-databases". */
  id: string;
  /** The shell-sdk range the remote was built against, for example "^1.0.0". */
  sdk: string;
  routes: RemoteRoute[];
  nav: NavItem[];
  search?: SearchProvider<Ctx>;
  /** Registered by the shell as the i18next namespace named after `id`. */
  translations?: Translations;
}

/** One remote in an environment's remote manifest. */
export interface RemoteManifestEntry {
  id: string;
  /** Module Federation container name, for example "mfe_databases". */
  name: string;
  version: string;
  /** URL of the remote's mf-manifest.json or remoteEntry.js; relative URLs resolve against the manifest. */
  entry: string;
  /** The shell-sdk range the remote declares (checked again when the module loads). */
  sdk?: string;
}

/**
 * The per-environment remote manifest (remotes.json). It lives in the GitOps repository and says which
 * version of each remote the shell loads; changing it is a pull request, and rollback is a change back.
 */
export interface RemoteManifest {
  environment: string;
  remotes: RemoteManifestEntry[];
  /** Feature flags for this environment, read through the shell context's flags. */
  flags?: Record<string, boolean>;
}
