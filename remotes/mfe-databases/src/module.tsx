import { DatabaseIcon } from '@patternfly/react-icons';
import { ownedResourcePath, resourceSearch } from '@tatv/resource-ui';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Databases = lazyPage(() => import('./pages/Databases').then((m) => m.Databases));
const DatabaseDetail = lazyPage(() => import('./pages/DatabaseDetail').then((m) => m.DatabaseDetail));

/** Managed databases, replicas and endpoints (owned by Provisioning). */
export default defineTenantRemote({
  id: 'mfe-databases',
  sdk: tatv.federation.sdk,
  translations,
  routes: [
    { path: '/databases', element: <Databases /> },
    { path: '/databases/:id', element: <DatabaseDetail /> },
  ],
  nav: [{ id: 'databases', label: 'nav.databases', path: '/databases', order: 60, icon: <DatabaseIcon /> }],
  search: resourceSearch(['db']),
  resourcePath: ownedResourcePath(['db']),
});
