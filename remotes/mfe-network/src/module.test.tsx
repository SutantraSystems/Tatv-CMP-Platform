import { remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-network', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('shows the project network, subnets and security group in the current region', async () => {
    await renderTenantRemote(remote, '/network');
    await screen.findByRole('heading', { name: 'VPC — network and security', level: 1 });
    await screen.findByText('default-vpc · India-West');
    await screen.findByText('Security group: default');
  });
});
