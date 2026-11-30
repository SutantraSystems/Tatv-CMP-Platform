import { expect, test } from '@playwright/test';
import { go, signInTenant, signOutTenant, trackProblems } from './support';

test.describe('tenant portal', () => {
  test('every area loads from its own remote, without errors or CSP violations', async ({ page }) => {
    const problems = trackProblems(page);
    await signInTenant(page);
    const pages: [string, string | RegExp][] = [
      ['All services', 'All services'],
      ['VPC', 'VPC — network and security'],
      ['Virtual machines', 'Virtual machines'],
      ['Kubernetes clusters', 'Kubernetes clusters'],
      ['Storage', 'Storage'],
      ['Databases', 'Databases'],
      ['IAM', 'Identity and access'],
      ['Monitoring and logs', 'Monitoring and logs'],
      ['Activity and approvals', 'Activity and approvals'],
      ['Dashboard', /Welcome back, Meera/],
    ];
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const [link, heading] of pages) {
      await nav.getByRole('link', { name: link, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    }
    await expect(page.getByText('Some parts of the portal could not be loaded')).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test('a large VM waits for approval by a different tenant admin', async ({ page }) => {
    await signInTenant(page, 'u-ravi');
    await go(page, '#/catalog/vm-linux/create');
    await page.getByLabel(/Instance name/).fill('e2e-large-01');
    await page.getByText('l.large', { exact: true }).click();
    await page.getByRole('button', { name: 'Submit for approval' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Virtual machines' })).toBeVisible();
    const row = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'e2e-large-01' }) });
    await expect(row.getByText('Awaiting approval')).toBeVisible();

    await signOutTenant(page);
    await signInTenant(page, 'u-meera', { load: false });
    await go(page, '#/activity');
    const request = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'e2e-large-01' }) });
    await request.getByRole('button', { name: 'Approve' }).click();
    await expect(request.getByText('Succeeded')).toBeVisible({ timeout: 20_000 });
  });

  test('search gathers results from several remotes and links to their pages', async ({ page }) => {
    await signInTenant(page);
    const search = page.getByRole('textbox', { name: 'Search resources and services' });
    await search.fill('orders');
    await search.press('Enter');
    await expect(page.getByText('Resources (1)')).toBeVisible();
    await page.getByRole('link', { name: 'orders-db' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'orders-db' })).toBeVisible();
    await expect(page).toHaveURL(/#\/databases\/db-/);
  });

  test('a resource permalink resolves to the page of the remote that owns it', async ({ page }) => {
    await signInTenant(page);
    await go(page, '#/activity');
    await page.getByRole('link', { name: 'orders-db' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'orders-db' })).toBeVisible();
    await expect(page).toHaveURL(/#\/databases\/db-/);
  });

  test('language changes reach every remote through the shared i18next instance', async ({ page }) => {
    await signInTenant(page);
    await page.getByRole('button', { name: /Account menu for/ }).click();
    await page.getByRole('button', { name: 'हिन्दी' }).click();
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'डैशबोर्ड' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'वर्चुअल मशीनें' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /फिर से स्वागत है/ })).toBeVisible();
  });

  test('a remote that cannot be loaded leaves the rest of the portal working', async ({ page }) => {
    await page.route('**/mfe/mfe-iam/**', (route) => route.abort());
    await signInTenant(page);
    await expect(page.getByText('Some parts of the portal could not be loaded')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'IAM' })).toHaveCount(0);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Databases' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Databases' })).toBeVisible();
    await go(page, '#/iam');
    await expect(page.getByRole('heading', { level: 1, name: 'This page is not available right now' })).toBeVisible();
  });
});
