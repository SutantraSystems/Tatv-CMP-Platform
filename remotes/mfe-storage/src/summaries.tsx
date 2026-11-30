import { HddIcon } from '@patternfly/react-icons';
import type { Resource } from '@tatv/api-clients';
import { StatCard } from '@tatv/design-system';
import { CostCard } from '@tatv/resource-ui';

export function StorageSummary({ rows }: { rows: Resource[] }) {
  const live = rows.filter((r) => r.status !== 'awaiting_approval');
  const gb = (id: string) => live.filter((r) => r.catalogItemId === id).reduce((s, r) => s + Number(r.spec.sizeGb ?? 0), 0);
  const count = (id: string) => live.filter((r) => r.catalogItemId === id).length;
  return (
    <div className="stat-grid stat-grid--4">
      <StatCard label="Block volumes" value={`${gb('block').toLocaleString('en-IN')} GB`} sub={`${count('block')} volume${count('block') === 1 ? '' : 's'}`} icon={<HddIcon />} />
      <StatCard label="File shares" value={`${gb('file').toLocaleString('en-IN')} GB`} sub={`${count('file')} share${count('file') === 1 ? '' : 's'}`} icon={<HddIcon />} tone="teal" />
      <StatCard label="Object storage" value={count('object')} sub="Buckets · billed per GB stored" icon={<HddIcon />} tone="violet" />
      <CostCard rows={live} />
    </div>
  );
}
