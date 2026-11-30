import { remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-iam', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('lists members, and lets a tenant admin invite users', async () => {
    await renderTenantRemote(remote, '/iam');
    await screen.findByRole('heading', { name: 'Identity and access', level: 1 });
    await screen.findByText('Neha Sharma');
    await screen.findByRole('button', { name: 'Invite user' });
  });

  it('does not offer invitations to a project operator', async () => {
    await renderTenantRemote(remote, '/iam', { userId: 'u-ravi' });
    await screen.findByText('Neha Sharma');
    expect(screen.queryByRole('button', { name: 'Invite user' })).toBeNull();
  });
});
