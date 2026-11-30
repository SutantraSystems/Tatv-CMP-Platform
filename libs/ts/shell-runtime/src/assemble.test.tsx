import type { RemoteModule } from '@tatv/shell-sdk';
import { buildNav, buildRoutes } from './assemble';
import { checkRemoteModule } from './load-remotes';

const remote = (id: string, nav: RemoteModule['nav'], routes: RemoteModule['routes'] = []): RemoteModule => ({ id, sdk: '^1.0.0', nav, routes });

describe('navigation from remotes', () => {
  const modules = [
    remote('mfe-storage', [{ id: 'storage', label: 'nav.storage', path: '/storage', order: 50 }]),
    remote('mfe-compute', [
      { id: 'k8s', label: 'nav.k8s', path: '/kubernetes', order: 41, group: { id: 'compute', label: 'nav.compute' } },
      { id: 'vms', label: 'nav.vms', path: '/vms', order: 40, group: { id: 'compute', label: 'nav.compute' } },
    ]),
    remote('mfe-dashboard', [{ id: 'dashboard', label: 'nav.dashboard', path: '/', order: 10 }]),
    remote('ops-revenue', [{ id: 'revenue', label: 'Revenue', path: '/revenue', order: 45, permission: 'revenue' }]),
  ];

  it('orders items across remotes and gathers grouped items', () => {
    const nav = buildNav(modules, () => true);
    expect(nav.map((s) => (s.kind === 'item' ? s.entry.item.id : `[${s.entries.map((e) => e.item.id).join(',')}]`))).toEqual(['dashboard', '[vms,k8s]', 'revenue', 'storage']);
  });

  it('hides items the user may not see', () => {
    const nav = buildNav(modules, (p) => p !== 'revenue');
    expect(nav.some((s) => s.kind === 'item' && s.entry.item.id === 'revenue')).toBe(false);
  });
});

describe('routes from remotes', () => {
  it('keeps the first owner of a path and guards routes by permission', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const routes = buildRoutes(
      [
        remote('ops-tenants', [], [{ path: '/tenants', element: <p>tenants</p>, permission: 'tenants' }, { path: '/onboard', element: <p>onboard</p>, permission: 'onboard' }]),
        remote('ops-other', [], [{ path: '/tenants', element: <p>clash</p> }]),
      ],
      (p) => p === 'tenants',
      <p>denied</p>,
    );
    expect(routes.map((r) => r.path)).toEqual(['/tenants', '/onboard']);
    expect(errors).toHaveBeenCalledWith(expect.stringContaining('claimed by both ops-tenants and ops-other'));
    expect((routes[1]!.element as JSX.Element).props.children).toBe('denied');
    errors.mockRestore();
  });
});

describe('remote module checks', () => {
  const entry = { id: 'mfe-iam', name: 'mfe_iam', version: '0.1.0', entry: 'x' };

  it('accepts a module that matches the contract', () => {
    expect(checkRemoteModule(remote('mfe-iam', []), entry, '1.2.0').id).toBe('mfe-iam');
  });

  it('refuses a module for another id, a malformed module, or an incompatible shell-sdk', () => {
    expect(() => checkRemoteModule(remote('mfe-other', []), entry, '1.0.0')).toThrow(/identifies itself/);
    expect(() => checkRemoteModule({ id: 'mfe-iam' }, entry, '1.0.0')).toThrow(/contract/);
    expect(() => checkRemoteModule(null, entry, '1.0.0')).toThrow(/did not export/);
    expect(() => checkRemoteModule(remote('mfe-iam', []), entry, '2.0.0')).toThrow(/built for shell-sdk \^1.0.0/);
  });
});
