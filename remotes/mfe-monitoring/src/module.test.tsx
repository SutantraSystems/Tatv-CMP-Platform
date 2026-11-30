import { fireEvent, remoteContractProblems, renderTenantRemote, screen } from '@tatv/test-utils';
import remote from './module';

describe('mfe-monitoring', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('shows metrics, logs and alerts for the project', async () => {
    await renderTenantRemote(remote, '/monitoring');
    await screen.findByRole('heading', { name: 'Monitoring and logs', level: 1 });
    await screen.findByText('Compute at a glance, last 24 hours');
    fireEvent.click(screen.getByRole('tab', { name: /Alerts/ }));
    await screen.findByRole('button', { name: 'Create alert rule' });
  });
});
