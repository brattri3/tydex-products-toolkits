import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('UI Interactive Reactions & Co-dependent Dynamic Elements', () => {
  const screenshotsDir = path.resolve('artifacts/interaction_steps');

  test.beforeAll(async () => {
    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
    }
  });

  test('1. Broadband Studio - Presets, Sliders, Solver Modes & Tabs', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/broadband');
    await page.waitForLoadState('networkidle');

    // Dismiss welcome dialog if present
    const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
    if (await getStartedBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await getStartedBtn.click();
    }
    await page.waitForTimeout(400);

    // Step 1: Initial state (H polarization)
    await page.screenshot({ path: path.join(screenshotsDir, '01_broadband_initial_h.png'), fullPage: false });

    // Step 2: Click +45° preset on Input State (Section 0)
    const inputSection = page.locator('section').first();
    const plus45Btn = inputSection.getByRole('button', { name: '+45°' });
    await plus45Btn.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '02_broadband_input_45.png'), fullPage: false });

    // Step 3: Click RCP preset on Input State
    const rcpBtn = inputSection.getByRole('button', { name: 'RCP' });
    await rcpBtn.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '03_broadband_input_rcp.png'), fullPage: false });

    // Step 4: Click LCP preset on Target Polarization (Section 1)
    const targetSection = page.locator('section').nth(1);
    const lcpTargetBtn = targetSection.getByRole('button', { name: 'LCP' });
    await lcpTargetBtn.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '04_broadband_target_lcp.png'), fullPage: false });

    // Step 5: Change Optimization Mode dropdown to 'mono'
    const modeSelect = page.locator('select').first();
    await modeSelect.selectOption('mono');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(screenshotsDir, '05_broadband_opt_mode_mono.png'), fullPage: false });

    // Step 6: Click "Check Angles (Manual)" button
    const manualBtn = page.getByRole('button', { name: /Check Angles|Manual Check|Ручной расчет/i });
    if (await manualBtn.isVisible()) {
      await manualBtn.click();
      await page.waitForTimeout(600);
    }
    await page.screenshot({ path: path.join(screenshotsDir, '06_broadband_recalculated.png'), fullPage: false });

    // Step 7: Switch to Physics Tab
    const physicsTabBtn = page.getByRole('button', { name: /Physics|Физика/i });
    if (await physicsTabBtn.isVisible()) {
      await physicsTabBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(screenshotsDir, '07_broadband_physics_tab.png'), fullPage: false });
    }

    // Step 8: Switch to Visualization Tab
    const vizTabBtn = page.getByRole('button', { name: /Visualization|Визуализация/i });
    if (await vizTabBtn.isVisible()) {
      await vizTabBtn.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(screenshotsDir, '08_broadband_visualization_tab.png'), fullPage: false });
    }
  });

  test('2. Attenuator Studio - Unit Toggles, Frequency Tuning, Rotators & Direct Task', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/attenuator');
    await page.waitForLoadState('networkidle');

    // Wait for calibrated status card to appear
    const calibStatus = page.locator('div').filter({ hasText: /Calibrated Status|Output Beam State/i }).first();
    await expect(calibStatus).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(400);

    // Step 9: Initial Attenuator Dashboard
    await page.screenshot({ path: path.join(screenshotsDir, '09_attenuator_initial.png'), fullPage: false });

    // Step 10: Toggle Dimension from % to dB
    const dbBtn = page.getByRole('button', { name: 'dB', exact: true }).first();
    if (await dbBtn.isVisible()) {
      await dbBtn.click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(screenshotsDir, '10_attenuator_db_dimension.png'), fullPage: false });
    }

    // Step 11: Change Cent. Freq input to 1.50 THz
    const freqInput = page.locator('input').first();
    await freqInput.fill('1.50');
    await freqInput.press('Enter');
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(screenshotsDir, '11_attenuator_freq_150.png'), fullPage: false });

    // Step 12: Change Rotator 1 angle to 45.0°
    const rotator1Input = page.locator('input').nth(3); // Rotator 1 input
    if (await rotator1Input.isVisible()) {
      await rotator1Input.fill('45.0');
      await rotator1Input.press('Enter');
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: path.join(screenshotsDir, '12_attenuator_rotator1_45.png'), fullPage: false });

    // Step 13: Switch Tab to "Direct Task"
    const directTabBtn = page.getByRole('button', { name: /Direct Task|Прямая задача/i });
    await directTabBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '13_attenuator_direct_task_view.png'), fullPage: false });

    // Step 14: Switch Tab to "Product Passport"
    const passportTabBtn = page.getByRole('button', { name: /Product Passport|Паспорт изделия/i });
    await passportTabBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '14_attenuator_passport.png'), fullPage: false });
  });

  test('3. Constructor Studio - Dynamic Converter Plates & Real-time Recalculation', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/constructor');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);

    // Step 15: Initial Constructor with 1 plate
    await page.screenshot({ path: path.join(screenshotsDir, '15_constructor_initial.png'), fullPage: false });

    // Step 16: Click '+' button to increase plates to 3
    const plusBtn = page.locator('h2').filter({ hasText: /Converter Plates/i }).locator('button').nth(1);
    await plusBtn.click();
    await page.waitForTimeout(200);
    await plusBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(screenshotsDir, '16_constructor_3_plates.png'), fullPage: false });

    // Step 17: Adjust Angle for Plate 1
    const plate1Angle = page.locator('div').filter({ hasText: /Plate 1/i }).locator('input').nth(1);
    if (await plate1Angle.isVisible()) {
      await plate1Angle.fill('45.0');
      await plate1Angle.press('Enter');
      await page.waitForTimeout(600);
    }
    await page.screenshot({ path: path.join(screenshotsDir, '17_constructor_angles_updated.png'), fullPage: false });
  });

  test('4. Global System Controls - Theme & Localization Switching', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/broadband');
    await page.waitForLoadState('networkidle');

    // Dismiss welcome dialog if present
    const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
    if (await getStartedBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await getStartedBtn.click();
    }
    await page.waitForTimeout(300);

    // Step 18: Toggle Light Theme
    const themeBtn = page.locator('header button').filter({ has: page.locator('svg.lucide-moon, svg.lucide-sun') }).first();
    await themeBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '18_broadband_light_theme.png'), fullPage: false });

    // Step 19: Switch Language to RU
    const ruBtn = page.getByRole('button', { name: 'RU', exact: true }).first();
    await ruBtn.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(screenshotsDir, '19_broadband_russian_locale.png'), fullPage: false });
  });
});
