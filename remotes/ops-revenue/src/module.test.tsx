import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-revenue', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('shows the run rate, overdue invoices and top tenants', async () => {
    await renderOperatorRemote(remote, '/revenue');
    await screen.findByRole('heading', { name: 'Revenue and billing', level: 1 });
    await screen.findByText('Overdue invoices');
    await screen.findByText('Top tenants');
  });
});
