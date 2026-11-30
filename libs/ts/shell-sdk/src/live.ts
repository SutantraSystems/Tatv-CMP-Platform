import { keepPreviousData, useQuery, type QueryKey } from '@tanstack/react-query';

/**
 * Server state that stays current (architecture §5.3, §5.4). It goes through the one QueryClient the shell
 * provides, so remotes reading the same data share the cache and requests are de-duplicated; the shell
 * refetches live queries whenever the API reports a change. While a new key loads, the previous data is shown.
 * Build keys with queryKeys from @tatv/api-clients.
 */
export function useLive<T>(key: QueryKey, load: () => Promise<T>): T | undefined {
  // Wrapped because TanStack Query does not accept undefined as data, and "nothing yet" is a valid answer here.
  const { data } = useQuery({ queryKey: key, queryFn: async () => ({ value: await load() }), placeholderData: keepPreviousData });
  return data?.value;
}

/** A new Idempotency-Key for a write: the same key never creates a second resource. */
export const newIdempotencyKey = () => crypto.randomUUID();
