import { test } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Capture Broadband Studio UI/UX Audit Gallery', () => {
  const auditDir = path.resolve('artifacts/broadband_ui_audit');

  test.beforeAll(async () => {
    if (!fs.existsSync(auditDir)) {
      fs.mkdirSync(auditDir, { recursive: true });
    }
  });

  test('capture all broadband studio panels and states', async ({ page }) => {
    // 1. Desktop Dark Mode Full View
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/broadband');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Ensure Dark Mode
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    if (!isDark) {
      const themeBtn = page.getByRole('button', { name: /toggle theme|theme/i });
      if (await themeBtn.isVisible()) await themeBtn.click();
      await page.waitForTimeout(300);
    }

    await page.screenshot({ path: path.join(auditDir, '01_broadband_desktop_dark.png'), fullPage: false });

    // 2. Input Panel Close-up
    const inputPanel = page.locator('aside, .styled-scrollbar, [class*="InputPanel"]').first();
    await inputPanel.screenshot({ path: path.join(auditDir, '02_input_panel_closeup.png') });

    // 3. Plot Panel Close-up
    const plotPanel = page.locator('[class*="PlotPanel"], .recharts-responsive-container').first().locator('xpath=ancestor::div[contains(@class, "bg-dusty-800") or contains(@class, "dark:bg-midnight-800")][1]');
    if (await plotPanel.isVisible()) {
      await plotPanel.screenshot({ path: path.join(auditDir, '03_plot_panel_closeup.png') });
    }

    // 4. Metrics Panel Close-up
    const metricsPanel = page.locator('[class*="MetricsPanel"], h2:has-text("Metrics"), h2:has-text("Метрики")').first().locator('xpath=ancestor::div[contains(@class, "bg-dusty-800") or contains(@class, "dark:bg-midnight-800")][1]');
    if (await metricsPanel.isVisible()) {
      await metricsPanel.screenshot({ path: path.join(auditDir, '04_metrics_panel_closeup.png') });
    }

    // 5. Log Console Close-up
    const logPanel = page.locator('[class*="LogPanel"], span:has-text("LOGS"), span:has-text("ЛОГИ")').first().locator('xpath=ancestor::div[contains(@class, "bg-dusty-800") or contains(@class, "dark:bg-midnight-800")][1]');
    if (await logPanel.isVisible()) {
      await logPanel.screenshot({ path: path.join(auditDir, '05_log_panel_closeup.png') });
    }

    // 6. Settings Drawer Open
    const settingsBtn = page.locator('button').filter({ has: page.locator('svg.lucide-settings, svg.lucide-sliders') }).first();
    if (await settingsBtn.isVisible()) {
      await settingsBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(auditDir, '06_settings_drawer.png'), fullPage: false });

      // Close settings
      const closeBtn = page.locator('button').filter({ has: page.locator('svg.lucide-x') }).first();
      if (await closeBtn.isVisible()) {
        await closeBtn.click();
        await page.waitForTimeout(300);
      }
    }

    // 7. Desktop Light Mode Full View
    const themeBtn = page.getByRole('button', { name: /toggle theme|theme/i });
    if (await themeBtn.isVisible()) {
      await themeBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(auditDir, '07_broadband_desktop_light.png'), fullPage: false });
    }

    // 8. Mobile View (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(auditDir, '08_broadband_mobile_inputs.png'), fullPage: true });

    // Switch to Analysis tab on mobile
    const analysisTab = page.getByRole('button', { name: /view spectra|спектры/i });
    if (await analysisTab.isVisible()) {
      await analysisTab.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(auditDir, '09_broadband_mobile_analysis.png'), fullPage: true });
    }
  });
});
