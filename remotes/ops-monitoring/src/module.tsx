import { ChartLineIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';

const OpsMonitoring = lazyPage(() => import('./pages/Monitoring').then((m) => m.OpsMonitoring));

/** Platform metrics, platform and security logs, alerts, and tenant telemetry totals (owned by Operations). */
export default defineOperatorRemote({
  id: 'ops-monitoring',
  sdk: tatv.federation.sdk,
  routes: [{ path: '/monitoring', element: <OpsMonitoring />, permission: 'monitoring' }],
  nav: [{ id: 'monitoring', label: 'Monitoring and logs', path: '/monitoring', order: 60, icon: <ChartLineIcon />, permission: 'monitoring' }],
});
