import { Label } from '@patternfly/react-core';
import { PENDING_NAME, type Resource } from '@tatv/api-clients';

/** Shown while a decommission or permanent-deletion request waits for approval. */
export function PendingLabel({ r }: { r: Resource }) {
  if (!r.pending) return null;
  return (
    <Label color="orange" isCompact>
      {PENDING_NAME[r.pending.action] ?? 'Request'} awaiting approval
    </Label>
  );
}
