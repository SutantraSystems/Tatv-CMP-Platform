import { lazy, type ComponentType } from 'react';

/** Rejects if the promise has not settled in time, so a hung request ends in the error boundary, not a spinner. */
export function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(String(e)));
      },
    );
  });
}

/**
 * A page loaded on first use, with a load timeout (architecture §5.7). Keeps each remote's module small:
 * the shell loads every remote's module at start-up to build navigation, and pages load when opened.
 *
 *   const Dashboard = lazyPage(() => import('./pages/Dashboard').then((m) => m.Dashboard));
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- pages take any props; the route supplies none
export function lazyPage<C extends ComponentType<any>>(load: () => Promise<C>, timeoutMs = 20_000) {
  return lazy(() => withTimeout(load(), timeoutMs, 'The page took too long to load.').then((component) => ({ default: component })));
}
