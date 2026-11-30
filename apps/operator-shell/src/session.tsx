/**
 * The operator console's session: the signed-in operator and what their role may see and do, provided to
 * every operator remote as the OperatorShellContext. In production sign-in uses the separate operator
 * identity provider through the operator session gateway, reached only from the management network.
 */
import { useQueryClient } from '@tanstack/react-query';
import { ACCESS, type Operator } from '@tatv/api-clients';
import { createDemoOperatorApi } from '@tatv/demo-api';
import { Toasts, createFlags, telemetry, useRemotes, useToasts } from '@tatv/shell-runtime';
import { OperatorShellProvider, createEventBus, type OperatorShellContext } from '@tatv/shell-sdk';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

interface OpsSession extends OperatorShellContext {
  signIn: (id: string) => Promise<void>;
}

const Ctx = createContext<OpsSession | undefined>(undefined);

export function OpsSessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { manifest } = useRemotes();
  const [api] = useState(createDemoOperatorApi);
  const [events] = useState(() => createEventBus());
  const { toasts, notify, close } = useToasts();
  const [op, setOp] = useState<Operator>();
  const access = ACCESS[op?.role ?? 'business-admin'];

  // Live updates: whenever the operator API reports a change, every live query refetches.
  useEffect(
    () =>
      api.subscribe(() => {
        void queryClient.invalidateQueries();
        events.emit('api.changed', {});
      }),
    [api, queryClient, events],
  );

  const value: OpsSession = {
    api,
    op,
    access,
    can: (page) => access.pages.includes(page),
    async signIn(id) {
      const o = await api.signIn(id);
      setOp(o);
      events.emit('session.signed-in', { userId: o.id });
    },
    signOut() {
      setOp(undefined);
      queryClient.clear();
      events.emit('session.signed-out', {});
    },
    events,
    navigate,
    notify,
    flags: createFlags(manifest),
    telemetry,
  };
  return (
    <Ctx.Provider value={value}>
      <OperatorShellProvider value={value}>
        {children}
        <Toasts toasts={toasts} close={close} />
      </OperatorShellProvider>
    </Ctx.Provider>
  );
}

/** The shell's own view of the session, including sign-in (remotes use useOperatorShell). */
export function useOpsSession(): OpsSession {
  const s = useContext(Ctx);
  if (!s) throw new Error('useOpsSession must be used inside OpsSessionProvider');
  return s;
}
