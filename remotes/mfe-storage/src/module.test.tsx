import { remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-storage', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('lists block, file and object storage', async () => {
    await renderTenantRemote(remote, '/storage');
    await screen.findByRole('heading', { name: 'Storage', level: 1 });
    await screen.findByRole('link', { name: 'data-vol-01' });
    await screen.findByRole('link', { name: 'app-assets' });
  });

  it('shows a volume without power controls', async () => {
    await renderTenantRemote(remote, async (api) => `/storage/${(await api.listResources('prj-1')).find((r) => r.name === 'data-vol-01')!.id}`);
    await screen.findByRole('heading', { name: 'data-vol-01', level: 1 });
    expect(screen.queryByRole('button', { name: 'Shut down' })).toBeNull();
  });
});
