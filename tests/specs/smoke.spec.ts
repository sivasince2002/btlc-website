import { test, expect } from '@playwright/test';

test('homepage renders and has admin button', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Beyond The Limit Creations');
  await expect(page.locator('#openAdmin')).toBeVisible();
});
