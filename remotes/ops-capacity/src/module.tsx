import { ServerIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';

const Capacity = lazyPage(() => import('./pages/Capacity').then((m) => m.Capacity));

/** Allocation against installed capacity per region, with forecasts (owned by Operator). */
export default defineOperatorRemote({
  id: 'ops-capacity',
  sdk: tatv.federation.sdk,
  routes: [{ path: '/capacity', element: <Capacity />, permission: 'capacity' }],
  nav: [{ id: 'capacity', label: 'Capacity', path: '/capacity', order: 30, icon: <ServerIcon />, permission: 'capacity' }],
});
