import { ServerIcon } from '@patternfly/react-icons';
import { ownedResourcePath, resourceSearch } from '@tatv/resource-ui';
import { defineTenantRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { translations } from './i18n';

const VirtualMachines = lazyPage(() => import('./pages/VirtualMachines').then((m) => m.VirtualMachines));
const VmDetail = lazyPage(() => import('./pages/VmDetail').then((m) => m.VmDetail));
const KubernetesClusters = lazyPage(() => import('./pages/KubernetesClusters').then((m) => m.KubernetesClusters));
const ClusterDetail = lazyPage(() => import('./pages/ClusterDetail').then((m) => m.ClusterDetail));
const compute = { id: 'compute', label: 'nav.compute', icon: <ServerIcon /> };

/** Virtual machines and Kubernetes clusters (owned by Provisioning). */
export default defineTenantRemote({
  id: 'mfe-compute',
  sdk: tatv.federation.sdk,
  translations,
  routes: [
    { path: '/vms', element: <VirtualMachines /> },
    { path: '/vms/:id', element: <VmDetail /> },
    { path: '/kubernetes', element: <KubernetesClusters /> },
    { path: '/kubernetes/:id', element: <ClusterDetail /> },
  ],
  nav: [
    { id: 'vms', label: 'nav.vms', path: '/vms', order: 40, group: compute },
    { id: 'k8s', label: 'nav.k8s', path: '/kubernetes', order: 41, group: compute },
  ],
  search: resourceSearch(['vm', 'k8s']),
  resourcePath: ownedResourcePath(['vm', 'k8s']),
});
