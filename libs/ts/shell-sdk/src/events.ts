/**
 * Typed events between the shell and remotes (architecture §5.3). Remotes never import each other, so
 * anything beyond the URL travels here. A remote can add its own events by augmenting ShellEvents:
 *
 *   declare module '@tatv/shell-sdk' {
 *     interface ShellEvents { 'resource.changed': { id: string } }
 *   }
 */
export interface ShellEvents {
  /** The API reported a change; live queries are refetched. In production this comes over SSE from the session gateway. */
  'api.changed': Record<string, never>;
  'region.changed': { region: string };
  'project.changed': { projectId?: string };
  'session.signed-in': { userId: string };
  'session.signed-out': Record<string, never>;
}

export interface TypedEventBus<E extends object = ShellEvents> {
  /** Subscribes to an event; returns the function that unsubscribes. */
  on<K extends keyof E>(type: K, handler: (payload: E[K]) => void): () => void;
  emit<K extends keyof E>(type: K, payload: E[K]): void;
}

export function createEventBus<E extends object = ShellEvents>(): TypedEventBus<E> {
  const handlers = new Map<keyof E, Set<(payload: never) => void>>();
  return {
    on(type, handler) {
      const set = handlers.get(type) ?? new Set();
      set.add(handler as (payload: never) => void);
      handlers.set(type, set);
      return () => {
        set.delete(handler as (payload: never) => void);
      };
    },
    emit(type, payload) {
      for (const handler of handlers.get(type) ?? []) {
        try {
          (handler as (p: typeof payload) => void)(payload);
        } catch (e) {
          // One failing subscriber must not stop the others (failure isolation, architecture §5.7).
          console.error(`Event handler for "${String(type)}" failed`, e);
        }
      }
    },
  };
}
