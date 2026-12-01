import { WrenchIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';

const Operations = lazyPage(() => import('./pages/Operations').then((m) => m.Operations));

/** Service health, and failed or stuck workflows with retry (owned by Operator). */
export default defineOperatorRemote({
  id: 'ops-operations',
  sdk: tatv.federation.sdk,
  routes: [{ path: '/operations', element: <Operations />, permission: 'operations' }],
  nav: [{ id: 'operations', label: 'Operations', path: '/operations', order: 50, icon: <WrenchIcon />, permission: 'operations' }],
});
