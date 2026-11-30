/** Builds the shell's navigation and routes from the loaded remotes' modules. */
import type { NavGroup, NavItem, RemoteModule } from '@tatv/shell-sdk';
import type { ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';
import { RemoteBoundary } from './RemoteBoundary';

export interface NavEntry {
  remoteId: string;
  item: NavItem;
}

export type NavSection = { kind: 'item'; entry: NavEntry } | { kind: 'group'; group: NavGroup; remoteId: string; entries: NavEntry[] };

type AnyRemote = Pick<RemoteModule<never>, 'id' | 'nav' | 'routes'>;

/** Navigation across all remotes, in `order`, without items the user may not see; items naming a group are gathered under it. */
export function buildNav(modules: AnyRemote[], can: (permission: string) => boolean): NavSection[] {
  const entries = modules
    .flatMap((m) => m.nav.map((item) => ({ remoteId: m.id, item })))
    .filter((e) => !e.item.permission || can(e.item.permission))
    .sort((a, b) => a.item.order - b.item.order);
  const sections: NavSection[] = [];
  for (const entry of entries) {
    const group = entry.item.group;
    if (!group) {
      sections.push({ kind: 'item', entry });
      continue;
    }
    const existing = sections.find((s) => s.kind === 'group' && s.group.id === group.id);
    if (existing?.kind === 'group') existing.entries.push(entry);
    else sections.push({ kind: 'group', group, remoteId: entry.remoteId, entries: [entry] });
  }
  return sections;
}

/**
 * All remotes' routes, each inside its remote's error boundary. Routes the user may not open render
 * `denied` instead. If two remotes claim the same path, the first in the manifest wins and the clash is logged.
 */
export function buildRoutes(modules: AnyRemote[], can: (permission: string) => boolean, denied: ReactNode, resetKey?: string): RouteObject[] {
  const seen = new Map<string, string>();
  const routes: RouteObject[] = [];
  for (const m of modules) {
    for (const { permission, element, ...route } of m.routes) {
      const path = route.path ?? (route.index ? '(index)' : '');
      const owner = seen.get(path);
      if (owner) {
        console.error(`Route ${path} is claimed by both ${owner} and ${m.id}; ${owner} keeps it.`);
        continue;
      }
      seen.set(path, m.id);
      const guarded =
        permission && !can(permission) ? (
          denied
        ) : (
          <RemoteBoundary remoteId={m.id} resetKey={resetKey}>
            {element}
          </RemoteBoundary>
        );
      routes.push({ ...route, element: guarded } as RouteObject);
    }
  }
  return routes;
}
