import { RupeeSignIcon } from '@patternfly/react-icons';
import type { Resource } from '@tatv/api-clients';
import { resourceMonthly } from '@tatv/catalog';
import { StatCard, inr } from '@tatv/design-system';

/** The "Estimated cost" card that ends every resource list's summary. */
export function CostCard({ rows }: { rows: Resource[] }) {
  const m = rows.reduce((n, r) => n + (resourceMonthly(r) ?? 0), 0);
  return <StatCard label="Estimated cost" value={`${inr(m)}/mo`} sub={`≈ ${inr(m / 730, true)}/hr · indicative`} icon={<RupeeSignIcon />} tone="green" />;
}
