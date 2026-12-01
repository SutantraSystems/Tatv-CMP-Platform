import { NetworkIcon } from '@patternfly/react-icons';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const Network = lazyPage(() => import('./pages/Network').then((m) => m.Network));

/** VPC: networks, subnets and security groups (owned by Provisioning). */
export default defineTenantRemote({
  id: 'mfe-network',
  sdk: tatv.federation.sdk,
  translations,
  routes: [{ path: '/network', element: <Network /> }],
  nav: [{ id: 'network', label: 'nav.network', path: '/network', order: 30, icon: <NetworkIcon /> }],
});
