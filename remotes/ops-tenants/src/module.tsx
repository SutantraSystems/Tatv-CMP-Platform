import { BuildingIcon, PlusCircleIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';

const Tenants = lazyPage(() => import('./pages/Tenants').then((m) => m.Tenants));
const TenantDetail = lazyPage(() => import('./pages/TenantDetail').then((m) => m.TenantDetail));
const Onboard = lazyPage(() => import('./pages/Onboard').then((m) => m.Onboard));

/** Tenant list and detail, change requests and assisted onboarding (owned by Operator). */
export default defineOperatorRemote({
  id: 'ops-tenants',
  sdk: tatv.federation.sdk,
  routes: [
    { path: '/tenants', element: <Tenants />, permission: 'tenants' },
    { path: '/tenants/:id', element: <TenantDetail />, permission: 'tenants' },
    { path: '/onboard', element: <Onboard />, permission: 'onboard' },
  ],
  nav: [
    { id: 'tenants', label: 'Tenants', path: '/tenants', order: 20, icon: <BuildingIcon />, permission: 'tenants' },
    { id: 'onboard', label: 'Onboard tenant', path: '/onboard', order: 90, icon: <PlusCircleIcon />, permission: 'onboard' },
  ],
});
