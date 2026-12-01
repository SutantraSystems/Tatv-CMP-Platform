import { ThIcon } from '@patternfly/react-icons';
import { CATALOG } from '@tatv/catalog';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Catalog = lazyPage(() => import('./pages/Catalog').then((m) => m.Catalog));
const CreateResource = lazyPage(() => import('./pages/CreateResource').then((m) => m.CreateResource));

/** All services, marketplace listings, create forms from JSON Schema and estimates (owned by Ordering core). */
export default defineTenantRemote({
  id: 'mfe-catalog',
  sdk: tatv.federation.sdk,
  translations,
  routes: [
    { path: '/catalog', element: <Catalog /> },
    { path: '/catalog/:itemId/create', element: <CreateResource /> },
  ],
  nav: [{ id: 'catalog', label: 'nav.catalog', path: '/catalog', order: 20, icon: <ThIcon /> }],
  search: {
    group: 'services',
    title: 'Services',
    emptyText: 'No matching services.',
    order: 20,
    async search(query) {
      const q = query.toLowerCase();
      return CATALOG.filter((c) => `${c.name} ${c.description} ${c.group}`.toLowerCase().includes(q)).map((c) => ({
        id: c.id,
        title: c.name,
        to: c.available ? (c.preset ? `/catalog/${c.preset.itemId}/create?preset=${c.id}` : `/catalog/${c.id}/create`) : undefined,
        description: c.description,
      }));
    },
  },
});
