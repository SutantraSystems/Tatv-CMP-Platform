import { HistoryIcon } from '@patternfly/react-icons';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Activity = lazyPage(() => import('./pages/Activity').then((m) => m.Activity));

/** Every request as an operation, and approvals with separation of duties (owned by Ordering core). */
export default defineTenantRemote({
  id: 'mfe-activity',
  sdk: tatv.federation.sdk,
  translations,
  routes: [{ path: '/activity', element: <Activity /> }],
  nav: [{ id: 'activity', label: 'nav.activity', path: '/activity', order: 90, icon: <HistoryIcon /> }],
});
