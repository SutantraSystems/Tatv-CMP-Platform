import { remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-catalog', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('lists the catalog by category', async () => {
    await renderTenantRemote(remote, '/catalog');
    await screen.findByRole('heading', { name: 'All services', level: 1 });
    await screen.findByRole('heading', { name: 'Managed PostgreSQL' });
  });

  it('builds the create form from the catalog item schema', async () => {
    await renderTenantRemote(remote, '/catalog/vm-linux/create');
    await screen.findByRole('heading', { name: 'Create: Linux virtual machine' });
    await screen.findByLabelText(/Instance name/);
  });

  it('finds services for the global search', async () => {
    const results = await remote.search!.search('postgres', {} as never);
    expect(results.map((r) => [r.title, r.to])).toEqual([['Managed PostgreSQL', '/catalog/pg/create']]);
  });
});
