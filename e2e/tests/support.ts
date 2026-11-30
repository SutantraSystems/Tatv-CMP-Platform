import { expect, type Page } from '@playwright/test';

/** Collects page errors, console errors and Content-Security-Policy violations for the whole test. */
export function trackProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console error: ${m.text()}`);
  });
  return problems;
}

/** Signs in; with load: false, from the sign-in page already showing (keeping the demo API's state, as after signing out). */
export async function signInTenant(page: Page, userId = 'u-meera', { load = true } = {}) {
  if (load) await page.goto('/tenant/');
  await expect(page.getByRole('heading', { name: 'Sign in to your cloud' })).toBeVisible();
  await expect(page.locator('#demo-user option')).not.toHaveCount(0);
  await page.locator('#demo-user').selectOption(userId);
  await page.getByRole('button', { name: 'Sign in' }).click();
  // Signing in keeps the current page, so check the session rather than a particular page.
  await expect(page.getByRole('button', { name: /Account menu for/ })).toBeVisible();
}

export async function signOutTenant(page: Page) {
  await page.getByRole('button', { name: /Account menu for/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to your cloud' })).toBeVisible();
}

export async function signInOperator(page: Page, operatorId = 'op-vikram', { load = true } = {}) {
  if (load) await page.goto('/operator/');
  await expect(page.getByRole('heading', { name: 'Tatv Cloud Operations' })).toBeVisible();
  await expect(page.locator('#demo-operator option')).not.toHaveCount(0);
  await page.locator('#demo-operator').selectOption(operatorId);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('navigation', { name: 'Operator' })).toBeVisible();
}

/** Navigates inside the single-page app without reloading it (the demo API lives in the page). */
export async function go(page: Page, hash: string) {
  await page.evaluate((h) => {
    location.hash = h;
  }, hash);
}
