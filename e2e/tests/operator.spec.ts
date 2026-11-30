import { expect, test } from '@playwright/test';
import { go, signInOperator, trackProblems } from './support';

test.describe('operator console', () => {
  test('every page loads from its own remote, without errors or CSP violations', async ({ page }) => {
    const problems = trackProblems(page);
    await signInOperator(page, 'op-vikram');
    const nav = page.getByRole('navigation', { name: 'Operator' });
    for (const [link, heading] of [
      ['Tenants', 'Tenants'],
      ['Capacity', 'Capacity'],
      ['Revenue and billing', 'Revenue and billing'],
      ['Operations', 'Operations'],
      ['Monitoring and logs', 'Monitoring and logs'],
      ['Approvals', 'Approvals'],
      ['Audit log', 'Audit log'],
      ['Onboard tenant', 'Onboard a tenant'],
      ['Overview', 'Platform overview'],
    ]) {
      await nav.getByRole('link', { name: new RegExp(`^${link}`) }).click();
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    }
    await expect(page.getByText(/Chain verified|Some parts/)).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('a quota change needs a second platform admin (four-eyes rule)', async ({ page }) => {
    await signInOperator(page, 'op-priya');
    await go(page, '#/tenants');
    await page.getByRole('link', { name: 'Vidya Learning Pvt Ltd' }).click();
    await page.getByRole('button', { name: 'Change quota' }).click();
    const vcpus = page.getByRole('dialog').getByLabel('vCPUs');
    await vcpus.fill(String(Number(await vcpus.inputValue()) + 32));
    await page.getByRole('dialog').getByLabel('Reason').fill('Exam season traffic (e2e)');
    await page.getByRole('button', { name: 'Submit for approval' }).click();
    await expect(page.getByText('Request sent for approval.', { exact: false })).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Tatv Cloud Operations' })).toBeVisible();
    await signInOperator(page, 'op-vikram', { load: false });
    await go(page, '#/approvals');
    const row = page.getByRole('row').filter({ hasText: 'Exam season traffic (e2e)' });
    await row.getByRole('button', { name: 'Approve' }).click();
    await expect(row.getByText('Approved')).toBeVisible();
  });

  test('roles see only their pages, and deep links to other pages go to the overview', async ({ page }) => {
    await signInOperator(page, 'op-rahul');
    const nav = page.getByRole('navigation', { name: 'Operator' });
    await expect(nav.getByRole('link', { name: 'Revenue and billing' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Capacity' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Audit log' })).toHaveCount(0);
    await go(page, '#/audit');
    await expect(page.getByRole('heading', { level: 1, name: 'Platform overview' })).toBeVisible();
  });
});
