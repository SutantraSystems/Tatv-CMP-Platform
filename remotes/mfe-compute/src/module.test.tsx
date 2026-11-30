import type { CmpApi } from '@tatv/api-clients';
import { remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

const idOf = (name: string) => async (api: CmpApi) => (await api.listResources('prj-1')).find((r) => r.name === name)!.id;

describe('mfe-compute', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('lists virtual machines with their summary', async () => {
    await renderTenantRemote(remote, '/vms');
    await screen.findByRole('heading', { name: 'Virtual machines', level: 1 });
    await screen.findByRole('link', { name: 'web-prod-01' });
    await screen.findByText('Total instances');
  });

  it('shows a virtual machine with Connect and the disks tab', async () => {
    await renderTenantRemote(remote, async (api) => `/vms/${await idOf('web-prod-01')(api)}`);
    await screen.findByRole('heading', { name: 'web-prod-01', level: 1 });
    await screen.findByRole('button', { name: 'Connect' });
    await screen.findByRole('tab', { name: 'Storage and disks' });
  });

  it('owns the pages of virtual machines and clusters only', async () => {
    await renderTenantRemote(remote, '/kubernetes');
    await screen.findByRole('link', { name: 'apps-cluster' });
    expect(remote.resourcePath!({ id: 'db-1', catalogItemId: 'pg' } as never)).toBeUndefined();
    expect(remote.resourcePath!({ id: 'vm-1', catalogItemId: 'vm-windows' } as never)).toBe('/vms/vm-1');
  });
});
