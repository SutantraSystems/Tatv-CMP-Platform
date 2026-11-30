/// <reference types="@testing-library/jest-dom/vitest" />
/**
 * Test helpers (architecture §4.13): render a remote's routes inside a test shell — the same shell context
 * the real shells provide, backed by demo mode — and check a remote module against the shell contract.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ACCESS, type CmpApi, type OpsApi, type RegionId } from '@tatv/api-clients';
import { createMockApi, createOpsMock } from '@tatv/demo-api';
import { initI18n } from '@tatv/i18n';
import {
  OperatorShellProvider,
  SDK_VERSION,
  TenantShellProvider,
  createEventBus,
  satisfies,
  type OperatorRemoteModule,
  type OperatorShellContext,
  type RemoteModule,
  type ShellServices,
  type TenantRemoteModule,
  type TenantShellContext,
} from '@tatv/shell-sdk';
import { render } from '@testing-library/react';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { MemoryRouter, useNavigate, useRoutes } from 'react-router-dom';

export { fireEvent, screen, waitFor, within } from '@testing-library/react';

/** Everything wrong with a remote module, measured against the shell contract; empty when it is valid. */
export function remoteContractProblems(module: RemoteModule<never>, options: { languages?: string[] } = {}): string[] {
  const problems: string[] = [];
  if (!/^(mfe|ops)-[a-z][a-z0-9-]*$/.test(module.id)) problems.push(`id "${module.id}" is not a remote name such as mfe-compute or ops-tenants`);
  try {
    if (!satisfies(SDK_VERSION, module.sdk)) problems.push(`sdk range ${module.sdk} does not include shell-sdk ${SDK_VERSION}`);
  } catch (e) {
    problems.push(e instanceof Error ? e.message : String(e));
  }
  if (!module.routes.length) problems.push('it has no routes');
  const paths = module.routes.map((r) => r.path);
  paths.filter((p, i) => paths.indexOf(p) !== i).forEach((p) => problems.push(`route ${p} is declared twice`));
  for (const item of module.nav) {
    if (!paths.includes(item.path)) problems.push(`nav item ${item.id} points to ${item.path}, which is not one of its routes`);
  }
  for (const lng of options.languages ?? []) {
    if (!module.translations?.[lng]) problems.push(`no ${lng} translations`);
  }
  return problems;
}

function services(navigate: (to: string) => void): ShellServices {
  return {
    events: createEventBus(),
    navigate,
    notify: () => undefined,
    flags: { isEnabled: () => false },
    telemetry: { event: () => undefined },
  };
}

function Routes({ module }: { module: RemoteModule<never> }) {
  return useRoutes(module.routes.map(({ permission: _permission, ...r }) => r));
}

function Live({ api, client, children }: { api: { subscribe: (l: () => void) => () => unknown }; client: QueryClient; children: ReactNode }) {
  useEffect(() => {
    const off = api.subscribe(() => void client.invalidateQueries());
    return () => void off();
  }, [api, client]);
  return <>{children}</>;
}

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });

type Base = Omit<TenantShellContext, keyof ShellServices | 'region' | 'setRegion'>;

function TenantShell({ base, children }: { base: Base; children: ReactNode }) {
  const navigate = useNavigate();
  const [region, setRegion] = useState<RegionId>('in-west');
  return <TenantShellProvider value={{ ...base, ...services(navigate), region, setRegion }}>{children}</TenantShellProvider>;
}

/**
 * Renders a tenant remote at `path` for a signed-in demo user (Meera, a tenant admin, by default).
 * `path` may be a function of the demo API, for pages whose URL contains a resource ID.
 */
export async function renderTenantRemote(module: TenantRemoteModule, path: string | ((api: CmpApi) => Promise<string>), { userId = 'u-meera' } = {}) {
  initI18n(module.translations ? { [module.id]: module.translations } : {});
  const api = createMockApi({ seed: true, latencyMs: 0, delayMs: 50, limits: { vcpu: 96, ramGb: 384, volumeGb: 12000, gpus: 4, publicIps: 8 } });
  const user = await api.signIn(userId);
  const organisations = await api.listOrganisations(user);
  const organisation = organisations[0];
  const projects = organisation ? await api.listProjects(organisation.id) : [];
  const roles = organisation ? user.roles[organisation.id] ?? [] : [];
  const isAdmin = roles.some((r) => r === 'org-admin' || r === 'org-owner');
  const base: Base = {
    api,
    user,
    organisations,
    organisation,
    projects,
    project: projects[0],
    isAdmin,
    can: (p) => (p === 'admin' ? isAdmin : roles.includes(p)),
    signOut: () => undefined,
    selectOrganisation: () => undefined,
    selectProject: () => undefined,
  };
  const client = newClient();
  const at = typeof path === 'string' ? path : await path(api);
  const result = render(
    <QueryClientProvider client={client}>
      <Live api={api} client={client}>
        <MemoryRouter initialEntries={[at]}>
          <TenantShell base={base}>
            <Suspense fallback={null}>
              <Routes module={module as RemoteModule<never>} />
            </Suspense>
          </TenantShell>
        </MemoryRouter>
      </Live>
    </QueryClientProvider>,
  );
  return { ...result, api, user };
}

function OperatorShell({ value, children }: { value: Omit<OperatorShellContext, keyof ShellServices>; children: ReactNode }) {
  const navigate = useNavigate();
  return <OperatorShellProvider value={{ ...value, ...services(navigate) }}>{children}</OperatorShellProvider>;
}

/** Renders an operator remote at `path` for a signed-in demo operator (Vikram, a platform admin, by default). */
export async function renderOperatorRemote(module: OperatorRemoteModule, path: string | ((api: OpsApi) => Promise<string>), { operatorId = 'op-vikram' } = {}) {
  const api = createOpsMock({ latencyMs: 0, delayMs: 50 });
  const op = await api.signIn(operatorId);
  const access = ACCESS[op.role];
  const client = newClient();
  const at = typeof path === 'string' ? path : await path(api);
  const result = render(
    <QueryClientProvider client={client}>
      <Live api={api} client={client}>
        <MemoryRouter initialEntries={[at]}>
          <OperatorShell value={{ api, op, access, can: (page) => access.pages.includes(page), signOut: () => undefined }}>
            <Suspense fallback={null}>
              <Routes module={module as RemoteModule<never>} />
            </Suspense>
          </OperatorShell>
        </MemoryRouter>
      </Live>
    </QueryClientProvider>,
  );
  return { ...result, api, op };
}
