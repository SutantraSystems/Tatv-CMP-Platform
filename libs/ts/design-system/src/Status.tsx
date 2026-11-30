import { Label } from '@patternfly/react-core';

type Colour = 'green' | 'blue' | 'orange' | 'red' | 'grey' | 'purple';

const COLOURS: Record<string, Colour> = {
  active: 'green',
  succeeded: 'green',
  provisioning: 'blue',
  running: 'blue',
  starting: 'blue',
  stopping: 'blue',
  deleting: 'blue',
  upgrading: 'blue',
  failing_over: 'blue',
  scaling: 'blue',
  decommissioning: 'blue',
  restoring: 'blue',
  purging: 'blue',
  decommissioned: 'purple',
  awaiting_approval: 'orange',
  stopped: 'grey',
  deleted: 'grey',
  rejected: 'red',
  failed: 'red',
  error: 'red',
};

const TEXT: Partial<Record<string, string>> = { active: 'Running', awaiting_approval: 'Awaiting approval', failing_over: 'Failing over', scaling: 'Changing replicas' };

export const statusText = (status: string) => {
  const t = TEXT[status] ?? status.replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export const statusColour = (status: string): Colour => COLOURS[status] ?? 'grey';

/** Status of a resource or an operation, as a coloured label. */
export function StatusLabel({ status }: { status: string }) {
  return <Label color={statusColour(status)}>{statusText(status)}</Label>;
}

/** Coloured dot and text, as used under resource names in lists. */
export function StatusDot({ status }: { status: string }) {
  const c = statusColour(status);
  return (
    <span className={`status-dot status-dot--${c}`}>
      <span className="dot" aria-hidden="true" />
      {statusText(status)}
    </span>
  );
}
