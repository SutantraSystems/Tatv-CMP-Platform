import { Label } from '@patternfly/react-core';
import type { ChangeRequest, Health, KycStatus, TenantKind, TenantStatus } from '@tatv/api-clients';

export function TenantStatusLabel({ status }: { status: TenantStatus }) {
  const c = { active: 'green', suspended: 'red', onboarding: 'blue' } as const;
  return (
    <Label color={c[status]} isCompact>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Label>
  );
}

export function KycLabel({ kyc }: { kyc: KycStatus }) {
  const c = { verified: 'green', pending: 'orange', expired: 'red' } as const;
  return (
    <Label color={c[kyc]} variant="outline" isCompact>
      KYC {kyc}
    </Label>
  );
}

export function KindLabel({ kind, realm }: { kind: TenantKind; realm?: 'shared' | 'dedicated' }) {
  const c = { commercial: 'blue', government: 'purple', regulated: 'teal' } as const;
  return (
    <Label color={c[kind]} isCompact>
      {kind.charAt(0).toUpperCase() + kind.slice(1)}
      {realm ? ` · ${realm} realm` : ''}
    </Label>
  );
}

export function HealthDot({ status }: { status: Health }) {
  const c = { operational: 'green', degraded: 'orange', outage: 'red' } as const;
  return (
    <span className={`status-dot status-dot--${c[status]}`}>
      <span className="dot" aria-hidden="true" />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function ChangeStatusLabel({ status }: { status: ChangeRequest['status'] }) {
  const c = { pending: 'orange', approved: 'green', rejected: 'red' } as const;
  return <Label color={c[status]}>{status === 'pending' ? 'Awaiting approval' : status.charAt(0).toUpperCase() + status.slice(1)}</Label>;
}
