/**
 * The tenant portal's session: signed-in user, organisation, project and region, provided to every remote
 * as the TenantShellContext. In production sign-in runs through the session gateway (OIDC with Keycloak;
 * tokens never reach the browser) and the API client calls the same origin; here demo mode stands in.
 */
import { useQueryClient } from '@tanstack/react-query';
import type { Organisation, Project, RegionId, Role, User } from '@tatv/api-clients';
import { createDemoTenantApi } from '@tatv/demo-api';
import { Toasts, createFlags, telemetry, useRemotes, useToasts } from '@tatv/shell-runtime';
import { TenantShellProvider, createEventBus, type TenantShellContext } from '@tatv/shell-sdk';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

interface Session extends TenantShellContext {
  signIn: (userId: string) => Promise<void>;
}

const Ctx = createContext<Session | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { manifest } = useRemotes();
  const [api] = useState(createDemoTenantApi);
  const [events] = useState(() => createEventBus());
  const { toasts, notify, close } = useToasts();
  const [user, setUser] = useState<User>();
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [organisation, setOrganisation] = useState<Organisation>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project>();
  const [region, setRegion] = useState<RegionId>('in-west');

  // Live updates: whenever the API reports a change, every live query refetches (SSE from the session gateway in production).
  useEffect(
    () =>
      api.subscribe(() => {
        void queryClient.invalidateQueries();
        events.emit('api.changed', {});
      }),
    [api, queryClient, events],
  );

  useEffect(() => {
    if (!organisation) return;
    let live = true;
    void api.listProjects(organisation.id).then((ps) => {
      if (!live) return;
      setProjects(ps);
      setProject(ps[0]);
    });
    return () => {
      live = false;
    };
  }, [api, organisation]);

  const roles = organisation ? user?.roles[organisation.id] ?? [] : [];
  const isAdmin = roles.some((r) => r === 'org-admin' || r === 'org-owner');

  const value: Session = {
    api,
    user,
    organisations,
    projects,
    organisation,
    project,
    region,
    setRegion(r) {
      setRegion(r);
      events.emit('region.changed', { region: r });
    },
    isAdmin,
    can: (permission) => (permission === 'admin' ? isAdmin : roles.includes(permission as Role)),
    async signIn(userId) {
      const u = await api.signIn(userId);
      const orgs = await api.listOrganisations(u);
      setUser(u);
      setOrganisations(orgs);
      setOrganisation(orgs[0]);
      events.emit('session.signed-in', { userId: u.id });
    },
    signOut() {
      setUser(undefined);
      setOrganisations([]);
      setOrganisation(undefined);
      setProjects([]);
      setProject(undefined);
      queryClient.clear();
      events.emit('session.signed-out', {});
    },
    selectOrganisation: (id) => setOrganisation(organisations.find((o) => o.id === id)),
    selectProject(id) {
      setProject(projects.find((p) => p.id === id));
      events.emit('project.changed', { projectId: id });
    },
    events,
    navigate,
    notify,
    flags: createFlags(manifest),
    telemetry,
  };
  return (
    <Ctx.Provider value={value}>
      <TenantShellProvider value={value}>
        {children}
        <Toasts toasts={toasts} close={close} />
      </TenantShellProvider>
    </Ctx.Provider>
  );
}

/** The shell's own view of the session, including sign-in (remotes use useTenantShell). */
export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be used inside SessionProvider');
  return s;
}
