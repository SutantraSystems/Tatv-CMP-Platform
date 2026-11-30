import { CubesIcon, MemoryIcon, MicrochipIcon, ServerIcon } from '@patternfly/react-icons';
import type { Resource } from '@tatv/api-clients';
import { FLAVOURS } from '@tatv/catalog';
import { StatCard } from '@tatv/design-system';
import { CostCard } from '@tatv/resource-ui';

export function VmSummary({ rows }: { rows: Resource[] }) {
  const live = rows.filter((r) => r.status !== 'awaiting_approval');
  const f = (r: Resource) => FLAVOURS[String(r.spec.flavour)];
  const vcpu = live.reduce((n, r) => n + (f(r)?.vcpu ?? 0), 0);
  const ram = live.reduce((n, r) => n + (f(r)?.ramGb ?? 0), 0);
  return (
    <div className="stat-grid stat-grid--4">
      <StatCard
        label="Total instances"
        value={live.length}
        sub={`${live.filter((r) => r.status === 'active').length} running · ${live.filter((r) => r.status === 'stopped').length} shut down`}
        icon={<ServerIcon />}
      />
      <StatCard label="Total vCPUs" value={vcpu} sub="Allocated compute" icon={<MicrochipIcon />} />
      <StatCard label="Memory" value={`${ram} GB`} sub="Allocated RAM" icon={<MemoryIcon />} tone="violet" />
      <CostCard rows={live} />
    </div>
  );
}

export function K8sSummary({ rows }: { rows: Resource[] }) {
  const live = rows.filter((r) => r.status !== 'awaiting_approval');
  const workers = live.reduce((n, r) => n + Number(r.spec.workerCount ?? 0), 0);
  const gpus = live.reduce((n, r) => n + (FLAVOURS[String(r.spec.workerFlavour)]?.gpus ?? 0) * Number(r.spec.workerCount ?? 0), 0);
  return (
    <div className="stat-grid stat-grid--4">
      <StatCard label="Clusters" value={live.length} sub={`${live.filter((r) => r.spec.controlPlane === 'dedicated').length} with dedicated control plane`} icon={<CubesIcon />} tone="teal" />
      <StatCard label="Worker nodes" value={workers} sub="Across all node pools" icon={<ServerIcon />} />
      <StatCard label="GPUs" value={gpus} sub="In GPU node pools" icon={<MicrochipIcon />} tone="violet" />
      <CostCard rows={live} />
    </div>
  );
}
