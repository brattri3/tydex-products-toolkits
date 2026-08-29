import { test, expect } from '@playwright/test';
import { BroadbandPage } from './pages/BroadbandPage';

test.describe('Broadband Controls, Polarization Presets & Theme Testing', () => {
  test('preset selection, theme toggling, and calculations', async ({ page }) => {
    const broadbandPage = new BroadbandPage(page);
    await broadbandPage.goto();
    await broadbandPage.verifyPageLoaded();

    // 1. Initial State screenshot
    await broadbandPage.captureScreenshot('controls', '01_initial');

    // 2. Click Input State Presets
    await broadbandPage.clickInputPreset('H');
    await broadbandPage.clickInputPreset('RCP');

    // 3. Click Target State Presets
    await broadbandPage.clickTargetPreset('+45°');
    await broadbandPage.clickTargetPreset('LCP');

    await broadbandPage.captureScreenshot('controls', '02_presets_active');

    // 4. Test Theme Toggle (Dark <-> Light)
    await broadbandPage.toggleTheme();
    await broadbandPage.captureScreenshot('controls', '03_light_mode');
    await broadbandPage.toggleTheme(); // Return to dark

    // 5. Test Find Solution (Magic) Calculation
    await broadbandPage.calculate();
    await page.waitForTimeout(2000);
    await broadbandPage.captureScreenshot('controls', '04_calculation_result');

    // 6. Test Tab Navigation
    await broadbandPage.switchPlotTab('visualization');
    await broadbandPage.captureScreenshot('controls', '05_visualization_tab');

    await broadbandPage.switchPlotTab('advanced');
    await broadbandPage.captureScreenshot('controls', '06_physics_tab');

    // Ensure no horizontal scroll
    await broadbandPage.assertNoHorizontalScroll();
  });
});

