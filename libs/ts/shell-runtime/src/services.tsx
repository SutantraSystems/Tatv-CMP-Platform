import { Alert, AlertActionCloseButton, AlertGroup, List, ListItem } from '@patternfly/react-core';
import type { FeatureFlags, Notification, RemoteManifest, Telemetry } from '@tatv/shell-sdk';
import { useCallback, useEffect, useState } from 'react';
import type { FailedRemote } from './load-remotes';

/** Feature flags from the environment's remote manifest (OpenFeature with flagd in production). */
export function createFlags(manifest?: RemoteManifest): FeatureFlags {
  return { isEnabled: (flag) => manifest?.flags?.[flag] === true };
}

/**
 * Browser telemetry: events are dispatched as "tatv:telemetry" DOM events, where the OpenTelemetry
 * web SDK (architecture §5.6) picks them up in production. Nothing leaves the browser by itself.
 */
export const telemetry: Telemetry = {
  event(name, attributes) {
    window.dispatchEvent(new CustomEvent('tatv:telemetry', { detail: { name, attributes, at: Date.now() } }));
  },
};

type Toast = Notification & { key: number };

/** Toast notifications raised through the shell context's notify(). */
export function useToasts(): { toasts: Toast[]; notify: (n: Notification) => void; close: (key: number) => void } {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const close = useCallback((key: number) => setToasts((ts) => ts.filter((t) => t.key !== key)), []);
  const notify = useCallback((n: Notification) => setToasts((ts) => [...ts, { ...n, key: Date.now() + Math.random() }]), []);
  return { toasts, notify, close };
}

export function Toasts({ toasts, close }: { toasts: Toast[]; close: (key: number) => void }) {
  useEffect(() => {
    if (!toasts.length) return;
    const timer = setTimeout(() => close(toasts[0]!.key), 8000);
    return () => clearTimeout(timer);
  }, [toasts, close]);
  return (
    <AlertGroup isToast isLiveRegion>
      {toasts.map((t) => (
        <Alert key={t.key} variant={t.variant} title={t.title} actionClose={<AlertActionCloseButton onClose={() => close(t.key)} />}>
          {t.description}
        </Alert>
      ))}
    </AlertGroup>
  );
}

/** Says which parts of the app could not be loaded; everything else keeps working. */
export function RemoteLoadAlert({ failed }: { failed: FailedRemote[] }) {
  if (!failed.length) return null;
  return (
    <Alert variant="warning" isInline title="Some parts of the portal could not be loaded" className="remote-load-alert">
      The rest of the portal works as normal. Reload the page to try again.
      <List isPlain className="para-gap">
        {failed.map((f) => (
          <ListItem key={f.id}>
            <strong>{f.id}</strong>: {f.reason}
          </ListItem>
        ))}
      </List>
    </Alert>
  );
}
