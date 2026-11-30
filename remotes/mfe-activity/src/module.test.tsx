import { remoteContractProblems, renderTenantRemote, screen, within } from '@tatv/test-utils';
import remote from './module';

describe('mfe-activity', () => {
  it('meets the shell contract', () => {
    expect(remoteContractProblems(remote, { languages: ['en', 'hi'] })).toEqual([]);
  });

  it('lets an admin decide requests made by someone else', async () => {
    await renderTenantRemote(remote, '/activity');
    await screen.findByRole('heading', { name: 'Activity and approvals', level: 1 });
    const row = (await screen.findByRole('link', { name: 'llm-finetune-01' })).closest('tr')!;
    expect(within(row).getByRole('button', { name: 'Approve' })).toBeEnabled();
  });

  it('links each operation to the resource permalink', async () => {
    await renderTenantRemote(remote, '/activity');
    const link = await screen.findByRole('link', { name: 'llm-finetune-01' });
    expect(link.getAttribute('href')).toMatch(/^\/r\/vm-/);
  });
});
