import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Broadband Studio - Input Panel Interactive Exploration', () => {
  const tourDir = path.resolve('artifacts/input_panel_tour');

  test.beforeAll(async () => {
    if (!fs.existsSync(tourDir)) {
      fs.mkdirSync(tourDir, { recursive: true });
    }
  });

  test('exhaustive click-through tour of all InputPanel controls & reactions', async ({ page }) => {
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
    await expect(inputPanel).toBeVisible();

    // 01. Initial state
    await inputPanel.screenshot({ path: path.join(tourDir, '01_initial_panel.png') });
    await page.screenshot({ path: path.join(tourDir, '01_full_initial.png') });

    // 02. Click 'V' preset in Input State
    const inputSection = page.locator('section').first();
    await inputSection.getByRole('button', { name: 'V', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '02_input_preset_V.png') });

    // 03. Click '+45°' preset in Input State
    await inputSection.getByRole('button', { name: '+45°', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '03_input_preset_45.png') });

    // 04. Click 'RCP' preset in Input State
    await inputSection.getByRole('button', { name: 'RCP', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '04_input_preset_RCP.png') });

    // 05. Click 'LCP' preset in Input State
    await inputSection.getByRole('button', { name: 'LCP', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '05_input_preset_LCP.png') });

    // 06. Click unit toggle on Input Azimuth (deg <-> rad)
    const azUnitBtn = inputSection.locator('button').filter({ hasText: /deg|rad/i }).first();
    if (await azUnitBtn.isVisible()) {
      await azUnitBtn.click();
      await page.waitForTimeout(300);
      await inputPanel.screenshot({ path: path.join(tourDir, '06_input_azimuth_rad.png') });
      // Toggle back to deg
      await azUnitBtn.click();
      await page.waitForTimeout(200);
    }

    // 07. Click unit toggle on Input Ellipticity (a/b <-> deg)
    const ellUnitBtn = inputSection.locator('button').filter({ hasText: /a\/b|°|deg/i }).last();
    if (await ellUnitBtn.isVisible()) {
      await ellUnitBtn.click();
      await page.waitForTimeout(300);
      await inputPanel.screenshot({ path: path.join(tourDir, '07_input_ellipticity_deg.png') });
      // Toggle back to a/b
      await ellUnitBtn.click();
      await page.waitForTimeout(200);
    }

    // 08. Target Polarization: Click '+45°' preset
    const targetSection = page.locator('section').nth(1);
    await targetSection.getByRole('button', { name: '+45°', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '08_target_preset_45.png') });

    // 09. Target Polarization: Click 'RCP' preset
    await targetSection.getByRole('button', { name: 'RCP', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '09_target_preset_RCP.png') });

    // 10. Target Polarization: Click 'LCP' preset
    await targetSection.getByRole('button', { name: 'LCP', exact: true }).click();
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '10_target_preset_LCP.png') });

    // 11. Optimization Mode: Select 'mono' (Monochromatic)
    const modeSelect = page.locator('select').first();
    await modeSelect.selectOption('mono');
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '11_mode_monochromatic.png') });

    // 12. Optimization Mode: Switch back to 'achromatic'
    await modeSelect.selectOption('achromatic');
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '12_mode_achromatic.png') });

    // 13. Priority Dropdown: Select 'stability'
    const prioritySelect = page.locator('select').nth(1);
    await prioritySelect.selectOption('stability');
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '13_priority_stability.png') });

    // 14. Plate Orientations: Adjust angles for Plate 1, Plate 2, Plate 3
    const plateSection = page.locator('section').nth(3);
    const plate1Input = plateSection.locator('input').first();
    await plate1Input.fill('45.0');
    await plate1Input.press('Enter');

    const plate2Input = plateSection.locator('input').nth(1);
    await plate2Input.fill('90.0');
    await plate2Input.press('Enter');

    const plate3Input = plateSection.locator('input').nth(2);
    await plate3Input.fill('135.0');
    await plate3Input.press('Enter');
    await page.waitForTimeout(300);
    await inputPanel.screenshot({ path: path.join(tourDir, '14_plate_angles_adjusted.png') });

    // 15. Click "Check Angles (Manual)"
    const manualBtn = page.getByRole('button', { name: /Check Angles|Manual Check|Ручной расчет/i });
    if (await manualBtn.isVisible()) {
      await manualBtn.click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(tourDir, '15_manual_recalculated_full.png') });
    }

    // 16. Click "Find Solution (Magic)"
    const magicBtn = page.getByRole('button', { name: /Find Solution|Magic|Найти решение/i });
    if (await magicBtn.isVisible()) {
      await magicBtn.click();
      // Wait for optimization solver to return
      await page.waitForTimeout(2500);
      await inputPanel.screenshot({ path: path.join(tourDir, '16_magic_solved_panel.png') });
      await page.screenshot({ path: path.join(tourDir, '16_magic_solved_full.png') });
    }
  });
});
