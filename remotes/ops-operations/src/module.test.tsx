import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-operations', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('shows service health and workflows that can be retried', async () => {
    await renderOperatorRemote(remote, '/operations');
    await screen.findByRole('heading', { name: 'Operations', level: 1 });
    await screen.findByText('Failed and stuck workflows');
    expect((await screen.findAllByRole('button', { name: 'Retry' })).length).toBeGreaterThan(0);
  });
});
