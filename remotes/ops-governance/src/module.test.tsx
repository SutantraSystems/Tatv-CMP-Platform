import { remoteContractProblems, renderOperatorRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('ops-governance', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote)).toEqual([]);
  });

  it('lists change requests for four-eyes approval', async () => {
    await renderOperatorRemote(remote, '/approvals');
    await screen.findByRole('heading', { name: 'Approvals', level: 1 });
    await screen.findByText('GPUs 8 → 16, vCPUs 240 → 320');
  });

  it('verifies the audit hash chain', async () => {
    await renderOperatorRemote(remote, '/audit');
    await screen.findByText(/Chain verified: \d+ entries, no gaps or edits\./);
  });
});
