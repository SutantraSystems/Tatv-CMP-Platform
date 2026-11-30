import { ResourceDetail, type DetailTab } from '@tatv/resource-ui';
import { DbReplicas } from './DbReplicas';

/** Endpoints, instances by role and read-replica changes, on the database's detail page. */
const replicasTab: DetailTab = { key: 'replicas', title: 'Replicas and endpoints', render: (r) => <DbReplicas r={r} /> };

export function DatabaseDetail() {
  return <ResourceDetail kinds={['db']} tabs={[replicasTab]} />;
}
