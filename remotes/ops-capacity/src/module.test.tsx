import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-capacity', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('shows allocation and a forecast per region', async () => {
    await renderOperatorRemote(remote, '/capacity');
    await screen.findByRole('heading', { name: 'Capacity', level: 1 });
    await screen.findByText('India-West');
    expect((await screen.findAllByText(/Forecast:/)).length).toBe(2);
  });
});
