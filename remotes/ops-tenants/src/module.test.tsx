import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-tenants', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('lists enrolled tenants', async () => {
    await renderOperatorRemote(remote, '/tenants');
    await screen.findByRole('heading', { name: 'Tenants', level: 1 });
    await screen.findByRole('link', { name: 'Indus AI Research Lab' });
  });

  it('shows a tenant with the change actions the role allows', async () => {
    await renderOperatorRemote(remote, async (api) => `/tenants/${(await api.listTenants()).find((t) => t.name === 'Indus AI Research Lab')!.id}`);
    await screen.findByRole('heading', { name: 'Indus AI Research Lab', level: 1 });
    await screen.findByRole('button', { name: 'Change quota' });
    await screen.findByRole('button', { name: 'Suspend' });
  });

  it('offers assisted onboarding', async () => {
    await renderOperatorRemote(remote, '/onboard', { operatorId: 'op-rahul' });
    await screen.findByRole('heading', { name: 'Onboard a tenant', level: 1 });
  });
});
