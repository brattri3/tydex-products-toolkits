import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Broadband Studio - Micrometers (µm) vs Terahertz (THz) Dynamic Reactions', () => {
  const outputDir = path.resolve('artifacts/thz_um_tour');

  test.beforeAll(async () => {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
  });

  test('toggle between µm and THz and verify full UI co-dependency', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/broadband');
    await page.waitForLoadState('networkidle');

    // Dismiss welcome dialog if present
    const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
    if (await getStartedBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await getStartedBtn.click();
    }
    await page.waitForTimeout(400);

    const inputPanel = page.locator('div.w-full.max-w-\\[450px\\]').first();

    // 1. Initial State: Wavelength mode (µm)
    await page.screenshot({ path: path.join(outputDir, '01_full_wavelength_um.png'), fullPage: false });
    await inputPanel.screenshot({ path: path.join(outputDir, '01_panel_wavelength_um.png') });

    // 2. Click the unit toggle button 'µm' in the Optimization Mode section
    const optSection = page.locator('section').nth(2);
    const umUnitBtn = optSection.locator('button').filter({ hasText: /^µm$|^THz$/i }).first();
    await expect(umUnitBtn).toBeVisible();
    await umUnitBtn.click();
    await page.waitForTimeout(400);

    // 3. THz State: Frequency mode (THz)
    await page.screenshot({ path: path.join(outputDir, '02_full_frequency_thz.png'), fullPage: false });
    await inputPanel.screenshot({ path: path.join(outputDir, '02_panel_frequency_thz.png') });

    // 4. Click 'Check Angles (Manual)' in THz mode
    const manualBtn = page.getByRole('button', { name: /Check Angles|Manual Check|Ручной расчет/i });
    if (await manualBtn.isVisible()) {
      await manualBtn.click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(outputDir, '03_full_thz_recalculated.png'), fullPage: false });
    }

    // 5. Toggle back from THz to µm
    const thzUnitBtn = optSection.locator('button').filter({ hasText: /^µm$|^THz$/i }).first();
    await thzUnitBtn.click();
    await page.waitForTimeout(400);

    // 6. Restored Wavelength (µm) state
    await page.screenshot({ path: path.join(outputDir, '04_full_restored_um.png'), fullPage: false });
    await inputPanel.screenshot({ path: path.join(outputDir, '04_panel_restored_um.png') });
  });
});
