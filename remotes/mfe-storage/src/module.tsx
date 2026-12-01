import { HddIcon } from '@patternfly/react-icons';
import { ownedResourcePath, resourceSearch } from '@tatv/resource-ui';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Storage = lazyPage(() => import('./pages/Storage').then((m) => m.Storage));
const StorageDetail = lazyPage(() => import('./pages/StorageDetail').then((m) => m.StorageDetail));

/** Block volumes, file shares and object storage buckets (owned by Provisioning). */
export default defineTenantRemote({
  id: 'mfe-storage',
  sdk: tatv.federation.sdk,
  translations,
  routes: [
    { path: '/storage', element: <Storage /> },
    { path: '/storage/:id', element: <StorageDetail /> },
  ],
  nav: [{ id: 'storage', label: 'nav.storage', path: '/storage', order: 50, icon: <HddIcon /> }],
  search: resourceSearch(['storage']),
  resourcePath: ownedResourcePath(['storage']),
});
