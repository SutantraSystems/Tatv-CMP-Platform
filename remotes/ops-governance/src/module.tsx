import { ClipboardCheckIcon, ListIcon } from '@patternfly/react-icons';
import { defineOperatorRemote, lazyPage } from '@tatv/shell-sdk';
import { tatv } from '../package.json';
import { PendingApprovalsBadge } from './PendingApprovalsBadge';

const Approvals = lazyPage(() => import('./pages/Approvals').then((m) => m.Approvals));
const Audit = lazyPage(() => import('./pages/Audit').then((m) => m.Audit));

/** Four-eyes approvals and the hash-chained audit log with verification (owned by Operator). */
export default defineOperatorRemote({
  id: 'ops-governance',
  sdk: tatv.federation.sdk,
  routes: [
    { path: '/approvals', element: <Approvals />, permission: 'approvals' },
    { path: '/audit', element: <Audit />, permission: 'audit' },
  ],
  nav: [
    { id: 'approvals', label: 'Approvals', path: '/approvals', order: 70, icon: <ClipboardCheckIcon />, permission: 'approvals', Badge: PendingApprovalsBadge },
    { id: 'audit', label: 'Audit log', path: '/audit', order: 80, icon: <ListIcon />, permission: 'audit' },
  ],
});
