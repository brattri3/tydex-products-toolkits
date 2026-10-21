import { test, expect } from '@playwright/test';
import path from 'path';

test('Test scrolling to plate 8 in Constructor', async ({ page }) => {
  const screenshotDir = path.resolve('artifacts/screenshots');

  await page.goto('http://localhost:3000/constructor');
  await page.waitForLoadState('networkidle');

  // Click Plus button 7 times to add up to 8 plates
  const plusBtn = page.locator('button').filter({ has: page.locator('svg.lucide-plus') });
  for (let i = 0; i < 7; i++) {
    await plusBtn.click();
    await page.waitForTimeout(50);
  }

  // Scroll down to Plate 8
  const plate8 = page.locator('text=Plate 8');
  await plate8.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);

  await page.screenshot({ path: path.join(screenshotDir, 'constructor_scrolled_plate8.png'), fullPage: true });
});
