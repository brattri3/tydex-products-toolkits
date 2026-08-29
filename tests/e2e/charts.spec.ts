import { test, expect } from '@playwright/test';
import { BroadbandPage } from './pages/BroadbandPage';

test.describe('Graphical Elements Validation (Charts)', () => {

  test('should render bootstrap shadows (Area) on charts when enabled', async ({ page }) => {
    // 1. Mock calculate API with bootstrap uncertainty data
    await page.route('/api/calculate', async (route) => {
      const json = {
        angles: [0, 45, 90],
        metrics: { rms_ell: 0, rms_az: 0, avg_az_err_deg: 0, avg_purity: 1 },
        plots: {
          wavelengths: [100, 150, 200],
          ellipticity: [0, 0, 0],
          azimuth: [45, 45, 45],
        },
        uncertainty: {
          ellipticity: { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] },
          azimuth: { min: [30, 30, 30], max: [60, 60, 60] },
          retardation: { min: [80, 80, 80], max: [100, 100, 100] },
          eoa: { min: [0, 0, 0], max: [10, 10, 10] },
        },
      };
      await route.fulfill({ json });
    });

    const broadbandPage = new BroadbandPage(page);
    await broadbandPage.goto();

    // Trigger recalculation (Manual Check / Check Angles)
    const checkBtn = page.getByRole('button', { name: /Check Angles|Manual|Проверить углы|btn_recalculate/i });
    if (await checkBtn.isVisible()) {
      await checkBtn.click();
    }

    // Wait for Recharts wrapper
    const chartAreaContainer = page.locator('.recharts-wrapper').first();
    await expect(chartAreaContainer).toBeVisible();

    // Recharts Area element creates SVG with class recharts-area
    const areaShapes = page.locator('.recharts-area-area');
    await expect(areaShapes.first()).toBeAttached();

    // Verify presence of uncertainty confidence curve
    const minLine = page.locator('.recharts-line .recharts-line-curve').first();
    await expect(minLine).toBeAttached();

    // Verify no horizontal overflow
    await broadbandPage.assertNoHorizontalScroll();
  });
});

