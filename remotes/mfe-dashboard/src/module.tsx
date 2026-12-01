import { TachometerAltIcon } from '@patternfly/react-icons';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Dashboard = lazyPage(() => import('./pages/Dashboard').then((m) => m.Dashboard));

/** Overview, quota bars, approvals waiting and recent activity (owned by Ordering core). */
export default defineTenantRemote({
  id: 'mfe-dashboard',
  sdk: tatv.federation.sdk,
  translations,
  routes: [{ path: '/', element: <Dashboard /> }],
  nav: [{ id: 'dashboard', label: 'nav.dashboard', path: '/', order: 10, icon: <TachometerAltIcon /> }],
});
