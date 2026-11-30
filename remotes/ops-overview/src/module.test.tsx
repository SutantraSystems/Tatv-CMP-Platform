import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-overview', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('shows the platform overview with revenue for a platform admin', async () => {
    await renderOperatorRemote(remote, '/');
    await screen.findByRole('heading', { name: 'Platform overview', level: 1 });
    expect((await screen.findAllByText('Monthly run rate')).length).toBe(2);
  });

  it('hides revenue from a platform operator', async () => {
    await renderOperatorRemote(remote, '/', { operatorId: 'op-priya' });
    await screen.findByText('vCPUs allocated');
    expect(screen.queryByText('Monthly run rate')).toBeNull();
  });
});
