import type { Operator, OperatorAccess, OpsApi } from '@tatv/api-clients';
import { createContext, useContext } from 'react';
import type { RemoteModule } from './contract';
import type { ShellServices } from './services';

/**
 * What the operator console's shell provides to every operator remote. The console is internal only:
 * served on the management network, signed in through the operator identity provider, calling /operator/v1.
 */
export interface OperatorShellContext extends ShellServices {
  api: OpsApi;
  op?: Operator;
  /** What the signed-in operator's role may see and do. */
  access: OperatorAccess;
  /** Whether the operator may open a page, by its key (for example "revenue"). */
  can: (page: string) => boolean;
  signOut: () => void;
}

const OperatorShellCtx = createContext<OperatorShellContext | undefined>(undefined);

/** Used by the operator shell (and test-utils) only. */
export const OperatorShellProvider = OperatorShellCtx.Provider;

export function useOperatorShell(): OperatorShellContext {
  const ctx = useContext(OperatorShellCtx);
  if (!ctx) throw new Error('useOperatorShell must be used inside the operator shell (OperatorShellProvider).');
  return ctx;
}

/** An operator console remote. */
export type OperatorRemoteModule = RemoteModule<OperatorShellContext>;

/** Declares an operator remote's module (identity function, for type checking). */
export const defineOperatorRemote = (module: OperatorRemoteModule): OperatorRemoteModule => module;
