import type { Resource } from '@tatv/api-clients';
import { LIST_PATH, kindOf } from '@tatv/catalog';
import { resourcePermalink } from '@tatv/shell-sdk';

/** The canonical page of a resource: under its list, for example /vms/vm-01a2b3c. */
export function resourcePath(r: Pick<Resource, 'id' | 'catalogItemId'>): string {
  const kind = kindOf(r.catalogItemId);
  return kind ? `${LIST_PATH[kind]}/${r.id}` : resourcePermalink(r.id);
}
