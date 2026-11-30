import { Label } from '@patternfly/react-core';
import { queryKeys } from '@tatv/api-clients';
import { useLive, useOperatorShell } from '@tatv/shell-sdk';

/** Changes waiting, shown on the Approvals navigation item: others' requests for approvers, otherwise one's own. */
export function PendingApprovalsBadge() {
  const { api, op, access } = useOperatorShell();
  const changes = useLive(queryKeys.operator.changes(), () => api.listChangeRequests());
  const pending = changes?.filter((c) => c.status === 'pending' && (access.canApprove ? c.requestedBy !== op?.id : c.requestedBy === op?.id)).length ?? 0;
  if (!pending) return null;
  return (
    <Label isCompact color="orange" className="nav-count">
      {pending}
    </Label>
  );
}
