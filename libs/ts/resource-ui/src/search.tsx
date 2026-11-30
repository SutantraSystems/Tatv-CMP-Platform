import type { Resource, ResourceKind } from '@tatv/api-clients';
import { itemOf, kindOf, regionName } from '@tatv/catalog';
import { StatusDot } from '@tatv/design-system';
import type { SearchProvider, TenantShellContext } from '@tatv/shell-sdk';
import { resourcePath } from './paths';

const haystack = (r: Resource) =>
  `${r.name} ${r.id} ${r.addresses?.private ?? ''} ${r.addresses?.public ?? ''} ${Object.entries(r.tags)
    .map(([k, v]) => `${k}:${v}`)
    .join(' ')}`.toLowerCase();

/** Global search over the current project's resources of the given kinds (all regions): names, IDs, IPs and tags. */
export function resourceSearch(kinds: ResourceKind[]): SearchProvider<TenantShellContext> {
  return {
    group: 'resources',
    title: 'Resources',
    emptyText: 'No matching resources.',
    order: 10,
    async search(query, { api, project }) {
      if (!project) return [];
      const q = query.toLowerCase();
      const resources = await api.listResources(project.id);
      // Ranked by position in the API response, so results from several remotes merge back into one order.
      return resources
        .map((r, rank) => ({ r, rank }))
        .filter(({ r }) => kinds.includes(kindOf(r.catalogItemId)!) && haystack(r).includes(q))
        .map(({ r, rank }) => ({
          id: r.id,
          rank,
          title: r.name,
          to: resourcePath(r),
          description: (
            <>
              {itemOf(r.catalogItemId)?.name} · {regionName(r.region)} · <code>{r.id}</code>
            </>
          ),
          aside: <StatusDot status={r.status} />,
        }));
    },
  };
}

/** The `resourcePath` capability of a remote that shows the given kinds. */
export const ownedResourcePath = (kinds: ResourceKind[]) => (r: Resource) => (kinds.includes(kindOf(r.catalogItemId)!) ? resourcePath(r) : undefined);
