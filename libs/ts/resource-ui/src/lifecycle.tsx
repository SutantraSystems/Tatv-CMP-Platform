/** Workload lifecycle: shut down and start, decommission (7-day hold), restore and permanent deletion. */
import { Alert, AlertActionCloseButton, Button, Modal, ModalBody, ModalFooter, ModalHeader, TextInput } from '@patternfly/react-core';
import { ACTION_LABELS, APPROVAL_ACTIONS, ProblemError, RETENTION_DAYS, type Action, type LifecycleAction, type Problem, type Resource } from '@tatv/api-clients';
import { itemOf } from '@tatv/catalog';
import { newIdempotencyKey, useTenantShell } from '@tatv/shell-sdk';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** States from which each lifecycle action is possible (the API enforces the same rules). */
export const FROM: Record<LifecycleAction, Resource['status'][]> = {
  stop: ['active'],
  start: ['stopped'],
  decommission: ['active', 'stopped', 'error'],
  restore: ['decommissioned'],
  purge: ['decommissioned'],
};

/** Whether a lifecycle action applies to this resource right now. */
export const canDo = (r: Resource, a: LifecycleAction) =>
  FROM[a].includes(r.status) && !r.pending && !((a === 'stop' || a === 'start') && itemOf(r.catalogItemId)?.powerControl === false);

/** Request lifecycle actions for several workloads and collect per-workload problems. */
export function useLifecycle() {
  const { api, user } = useTenantShell();
  const [problems, setProblems] = useState<Problem[]>([]);
  const [notice, setNotice] = useState<string>();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function run(targets: Resource[], action: Action) {
    setProblems([]);
    const failed: Problem[] = [];
    let ok = 0;
    for (const r of targets) {
      try {
        await api.runAction(user!, r.id, action, newIdempotencyKey());
        ok++;
      } catch (e) {
        if (e instanceof ProblemError) failed.push({ ...e.problem, title: `${r.name}: ${e.problem.title}` });
        else throw e;
      }
    }
    setProblems(failed);
    if (ok) {
      const what = ok === 1 ? targets.find(() => true)?.name : `${ok} workloads`;
      setNotice(
        APPROVAL_ACTIONS.includes(action)
          ? `${ACTION_LABELS[action]} of ${what} submitted for approval. An organisation admin other than you must approve it under Activity and approvals.`
          : `${ACTION_LABELS[action]} requested for ${what}. Progress shows under Activity and approvals.`,
      );
    }
  }

  const messages = (
    <>
      {problems.map((p, i) => (
        <Alert
          key={i}
          variant="danger"
          isInline
          title={p.title}
          actionClose={<AlertActionCloseButton onClose={() => setProblems((ps) => ps.filter((_, j) => j !== i))} />}
          className="stack-gap"
        >
          {p.detail}
        </Alert>
      ))}
      {notice && <Alert variant="info" isInline title={notice} className="stack-gap" actionClose={<AlertActionCloseButton onClose={() => setNotice(undefined)} />} />}
    </>
  );
  return { run, messages };
}

/** Confirmation dialog for shut down, decommission and permanent deletion. */
export function LifecycleConfirm({
  confirm,
  onClose,
  onConfirm,
  shutdownNote,
}: {
  confirm?: { action: LifecycleAction; targets: Resource[] };
  onClose: () => void;
  onConfirm: (c: { action: LifecycleAction; targets: Resource[] }) => void;
  shutdownNote: string;
}) {
  const { t } = useTranslation('common');
  const [typed, setTyped] = useState('');
  useEffect(() => setTyped(''), [confirm]);
  const confirmText = confirm?.targets.length === 1 ? confirm.targets[0]!.name : 'DELETE';
  const needsApproval = !!confirm && APPROVAL_ACTIONS.includes(confirm.action);
  return (
    <Modal isOpen={!!confirm} onClose={onClose} variant="small" aria-labelledby="confirm-title">
      {confirm && (
        <>
          <ModalHeader
            title={`${ACTION_LABELS[confirm.action]} ${confirm.targets.length === 1 ? confirm.targets[0]!.name : `${confirm.targets.length} workloads`}?`}
            titleIconVariant={confirm.action === 'purge' ? 'danger' : 'warning'}
            labelId="confirm-title"
          />
          <ModalBody>
            {confirm.action === 'stop' && <p>{shutdownNote}</p>}
            {confirm.action === 'decommission' && (
              <>
                <p>
                  The workload is taken out of service and placed in a {RETENTION_DAYS}-day retention hold. Its compute and public-IP quota is released; its data is kept so it can be restored.
                </p>
                <p className="para-gap">After {RETENTION_DAYS} days it is permanently deleted automatically. Storage in the hold is billed until then.</p>
              </>
            )}
            {confirm.action === 'purge' && (
              <>
                <p>
                  Encryption keys are destroyed and all data, including volumes and snapshots, is crypto-erased. A certificate of sanitisation is issued. <strong>This cannot be undone.</strong>
                </p>
                <p className="para-gap">
                  Type <strong>{confirmText}</strong> to confirm.
                </p>
                <TextInput aria-label="Confirmation" value={typed} onChange={(_e, v) => setTyped(v)} className="para-gap" />
              </>
            )}
            {needsApproval && (
              <Alert
                variant="info"
                isInline
                isPlain
                className="para-gap"
                title="This needs approval. Nothing happens until an organisation admin other than you approves the request."
              />
            )}
            {confirm.targets.length > 1 && <p className="para-gap">Workloads: {confirm.targets.map((r) => r.name).join(', ')}.</p>}
          </ModalBody>
          <ModalFooter>
            <Button variant={confirm.action === 'stop' ? 'primary' : 'danger'} isDisabled={confirm.action === 'purge' && typed !== confirmText} onClick={() => onConfirm(confirm)}>
              {needsApproval ? 'Submit for approval' : ACTION_LABELS[confirm.action]}
            </Button>
            <Button variant="link" onClick={onClose}>
              {t('cancel')}
            </Button>
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}
