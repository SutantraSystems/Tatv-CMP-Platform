import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-monitoring', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('shows platform telemetry only', async () => {
    await renderOperatorRemote(remote, '/monitoring');
    await screen.findByRole('heading', { name: 'Monitoring and logs', level: 1 });
    await screen.findByText('Platform telemetry only');
    await screen.findByText('Compute: vCPU allocated vs used');
  });
});
