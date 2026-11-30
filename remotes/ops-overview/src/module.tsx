import { TachometerAltIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import pkg from '../package.json';

const Overview = lazyPage(() => import('./pages/Overview').then((m) => m.Overview));

/** Tenants, run rate, GPUs, open issues and pending changes at a glance (owned by Operator). */
export default defineOperatorRemote({
  id: 'ops-overview',
  sdk: pkg.tatv.federation.sdk,
  routes: [{ path: '/', element: <Overview /> }],
  nav: [{ id: 'overview', label: 'Overview', path: '/', order: 10, icon: <TachometerAltIcon /> }],
});
