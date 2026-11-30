import { ResourceDetail } from '@tatv/resource-ui';
import { VmConnect, vmDisksTab } from '../vm-detail';

export function VmDetail() {
  return <ResourceDetail kinds={['vm']} HeaderActions={VmConnect} tabs={[vmDisksTab]} />;
}
