import { test, expect } from '@playwright/test';
import path from 'path';

test('Test Constructor plates adding and input shrinking', async ({ page }) => {
  const screenshotDir = path.resolve('artifacts/screenshots');

  await page.goto('http://localhost:3000/constructor');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(screenshotDir, 'constructor_1_plate.png'), fullPage: true });

  // Click Plus button 7 times to add up to 8 plates
  const plusBtn = page.locator('button').filter({ has: page.locator('svg.lucide-plus') });
  for (let i = 0; i < 7; i++) {
    await plusBtn.click();
    await page.waitForTimeout(100);
  }

  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(screenshotDir, 'constructor_8_plates.png'), fullPage: true });
});
