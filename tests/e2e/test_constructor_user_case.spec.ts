import { test, expect } from '@playwright/test';

test('capture tabs in constructor', async ({ page }) => {
  await page.goto('http://localhost:3000/constructor');
  await page.waitForTimeout(1500);

  // Dashboard screenshot
  await page.screenshot({ path: 'artifacts/screenshots/constructor_tab_dashboard.png', fullPage: true });

  // Click Physics tab
  await page.getByRole('button', { name: 'Physics' }).click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'artifacts/screenshots/constructor_tab_physics.png', fullPage: true });

  // Click Visualization tab
  await page.getByRole('button', { name: 'Visualization' }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'artifacts/screenshots/constructor_tab_visualization.png', fullPage: true });
});
