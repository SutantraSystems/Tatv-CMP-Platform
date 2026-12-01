import { ChartLineIcon } from '@patternfly/react-icons';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Monitoring = lazyPage(() => import('./pages/Monitoring').then((m) => m.Monitoring));

/** Metrics, logs and alerts from the tenant observability plane (owned by Operations). */
export default defineTenantRemote({
  id: 'mfe-monitoring',
  sdk: tatv.federation.sdk,
  translations,
  routes: [{ path: '/monitoring', element: <Monitoring /> }],
  nav: [{ id: 'monitoring', label: 'nav.monitoring', path: '/monitoring', order: 80, icon: <ChartLineIcon /> }],
});
