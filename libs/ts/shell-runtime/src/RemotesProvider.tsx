import type { RemoteModule, Telemetry } from '@tatv/shell-sdk';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadRemotes, type LoadResult } from './load-remotes';

export interface RemotesState<M> extends LoadResult<M> {
  status: 'loading' | 'ready';
}

const RemotesCtx = createContext<RemotesState<RemoteModule<unknown>> | undefined>(undefined);

/** One load per manifest URL for the page's lifetime (React StrictMode runs effects twice in development). */
const pending = new Map<string, Promise<LoadResult<RemoteModule<unknown>>>>();

/** Loads the remotes once at start-up, in parallel with sign-in, and provides them to the shell. */
export function RemotesProvider({ manifestUrl = 'remotes.json', telemetry, children }: { manifestUrl?: string; telemetry?: Telemetry; children: ReactNode }) {
  const [state, setState] = useState<RemotesState<RemoteModule<unknown>>>({ status: 'loading', loaded: [], failed: [] });
  useEffect(() => {
    let live = true;
    let load = pending.get(manifestUrl);
    if (!load) {
      load = loadRemotes(manifestUrl, { telemetry });
      pending.set(manifestUrl, load);
    }
    void load.then((result) => live && setState({ status: 'ready', ...result }));
    return () => {
      live = false;
    };
  }, [manifestUrl, telemetry]);
  return <RemotesCtx.Provider value={state}>{children}</RemotesCtx.Provider>;
}

/** The loaded remotes, typed as the shell's remote module type. */
export function useRemotes<M extends RemoteModule<never>>(): RemotesState<M> {
  const state = useContext(RemotesCtx);
  if (!state) throw new Error('useRemotes must be used inside RemotesProvider.');
  return state as unknown as RemotesState<M>;
}
