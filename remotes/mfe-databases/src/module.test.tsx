import { fireEvent, remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-databases', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('lists databases with their summary', async () => {
    await renderTenantRemote(remote, '/databases');
    await screen.findByRole('heading', { name: 'Databases', level: 1 });
    await screen.findByRole('link', { name: 'orders-db' });
    await screen.findByText('Including replicas');
  });

  it('shows replicas and endpoints on the database page', async () => {
    await renderTenantRemote(remote, async (api) => `/databases/${(await api.listResources('prj-1')).find((r) => r.name === 'orders-db')!.id}`);
    fireEvent.click(await screen.findByRole('tab', { name: 'Replicas and endpoints' }));
    await screen.findByRole('button', { name: 'Change read replicas' });
    await screen.findByText('orders-db-ro.db.internal:5432');
  });
});
