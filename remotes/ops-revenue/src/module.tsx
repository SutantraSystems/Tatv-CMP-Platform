import { RupeeSignIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';

const Revenue = lazyPage(() => import('./pages/Revenue').then((m) => m.Revenue));

/** Run rate and invoices, by service and tenant type; business roles only (owned by Money). */
export default defineOperatorRemote({
  id: 'ops-revenue',
  sdk: tatv.federation.sdk,
  routes: [{ path: '/revenue', element: <Revenue />, permission: 'revenue' }],
  nav: [{ id: 'revenue', label: 'Revenue and billing', path: '/revenue', order: 40, icon: <RupeeSignIcon />, permission: 'revenue' }],
});
