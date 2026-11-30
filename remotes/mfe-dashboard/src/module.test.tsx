import { remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-dashboard', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('shows the overview, quota and approvals for the signed-in user', async () => {
    await renderTenantRemote(remote, '/');
    await screen.findByRole('heading', { name: 'Welcome back, Meera' });
    await screen.findByText('Quota for payments-prod');
    await screen.findByText('Awaiting approval (1)');
  });
});
