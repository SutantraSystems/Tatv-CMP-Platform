/**
 * TanStack Query keys for every API read. Shells and remotes share one QueryClient (architecture §5.3),
 * so two remotes reading the same data must use the same key, and a key must never be reused for
 * different data. Always build keys here.
 */
export const queryKeys = {
  tenant: {
    users: () => ['tenant', 'users'] as const,
    catalog: () => ['tenant', 'catalog'] as const,
    quota: (projectId: string | undefined) => ['tenant', 'quota', projectId] as const,
    resources: (projectId: string | undefined) => ['tenant', 'resources', projectId] as const,
    /** Resources of several projects at once (the dashboard's whole-tenant view). */
    resourcesOf: (projectIds: string[]) => ['tenant', 'resources-of', projectIds.join(',')] as const,
    operations: (projectId: string | undefined) => ['tenant', 'operations', projectId] as const,
    members: (organisationId: string | undefined) => ['tenant', 'members', organisationId] as const,
  },
  operator: {
    tenants: () => ['operator', 'tenants'] as const,
    tenant: (id: string) => ['operator', 'tenant', id] as const,
    capacity: () => ['operator', 'capacity'] as const,
    health: () => ['operator', 'health'] as const,
    workflows: () => ['operator', 'workflows'] as const,
    changes: () => ['operator', 'changes'] as const,
    audit: () => ['operator', 'audit'] as const,
  },
};
