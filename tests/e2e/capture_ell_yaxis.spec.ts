import { test } from '@playwright/test';
import * as path from 'path';

test('capture focused dual Y-axis on ellipticity chart', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/broadband');
  await page.waitForLoadState('networkidle');

  const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
  if (await getStartedBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await getStartedBtn.click();
  }
  await page.waitForTimeout(400);

  // Focus screenshot on the Ellipticity chart card
  const ellChartCard = page.locator('div').filter({ hasText: /ELLIPTICITY/i }).filter({ has: page.locator('.recharts-surface') }).first();
  await ellChartCard.screenshot({ path: path.resolve('artifacts/input_panel_tour/ellipticity_dual_yaxis.png') });
});
