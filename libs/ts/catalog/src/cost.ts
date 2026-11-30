import type { Resource } from '@tatv/api-clients';
import { monthlyPrice } from './catalog';

/** Indicative monthly cost of a resource while it is in its current state (compute is not billed when shut down). */
export function resourceMonthly(r: Resource): number | undefined {
  const full = monthlyPrice(r.catalogItemId, r.spec);
  if (full === undefined) return undefined;
  if (r.status === 'stopped' || r.status === 'decommissioned') return monthlyPrice(r.catalogItemId, r.spec, true);
  if (['awaiting_approval', 'rejected', 'deleted'].includes(r.status)) return 0;
  return full;
}

/** Month-to-date estimate: the monthly rate prorated over hours since the later of creation and the 1st of the month. */
export function monthToDate(r: Resource): number | undefined {
  const m = resourceMonthly(r);
  if (m === undefined) return undefined;
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  const from = Math.max(start.getTime(), new Date(r.createdAt).getTime());
  const hours = Math.max(0, (Date.now() - from) / 3600_000);
  return (m / 730) * hours;
}
