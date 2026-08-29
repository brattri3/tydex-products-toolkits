import { test, expect } from '@playwright/test';
import { HomePage } from './pages/HomePage';
import { BroadbandPage } from './pages/BroadbandPage';
import { AttenuatorPage } from './pages/AttenuatorPage';
import { ConstructorPage } from './pages/ConstructorPage';

interface ViewportConfig {
  name: string;
  category: 'mobile_portrait' | 'mobile_landscape' | 'tablet' | 'desktop_hd' | 'desktop_2k';
  width: number;
  height: number;
}

const VIEWPORTS: ViewportConfig[] = [
  // 1. Mobile Portrait
  { name: 'mobile_se_375x667', category: 'mobile_portrait', width: 375, height: 667 },
  { name: 'mobile_14_390x844', category: 'mobile_portrait', width: 390, height: 844 },

  // 2. Mobile Landscape
  { name: 'mobile_landscape_844x390', category: 'mobile_landscape', width: 844, height: 390 },

  // 3. Tablet
  { name: 'tablet_portrait_768x1024', category: 'tablet', width: 768, height: 1024 },
  { name: 'tablet_landscape_1024x768', category: 'tablet', width: 1024, height: 768 },

  // 4. Desktop HD
  { name: 'desktop_hd_1280x800', category: 'desktop_hd', width: 1280, height: 800 },
  { name: 'desktop_hd_1440x900', category: 'desktop_hd', width: 1440, height: 900 },

  // 5. Full HD / 2K
  { name: 'desktop_fhd_1920x1080', category: 'desktop_2k', width: 1920, height: 1080 },
  { name: 'desktop_2k_2560x1440', category: 'desktop_2k', width: 2560, height: 1440 },
];

test.describe('Responsive Viewport Matrix & Visual Validation', () => {

  test.describe('Command Center Hub (/)', () => {
    for (const vp of VIEWPORTS) {
      test(`renders cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.verifyPageLoaded();

        // Check horizontal scroll
        await homePage.assertNoHorizontalScroll();

        // Capture screenshot
        await homePage.captureScreenshot('01_home', vp.name);
      });
    }
  });

  test.describe('Broadband Studio (/broadband)', () => {
    for (const vp of VIEWPORTS) {
      test(`renders cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const broadbandPage = new BroadbandPage(page);
        await broadbandPage.goto();
        await broadbandPage.verifyPageLoaded();

        // Ensure inputs tab is active on compact viewports
        if (vp.width < 1024) {
          await broadbandPage.switchMobileTab('inputs');
        }

        // Verify presets are clickable
        await broadbandPage.clickInputPreset('H');
        await broadbandPage.clickTargetPreset('+45°');

        // Check horizontal scroll
        await broadbandPage.assertNoHorizontalScroll();

        // Capture screenshot
        await broadbandPage.captureScreenshot('02_broadband', vp.name);
      });
    }
  });

  test.describe('Attenuator Studio (/attenuator)', () => {
    for (const vp of VIEWPORTS) {
      test(`renders cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const attenuatorPage = new AttenuatorPage(page);
        await attenuatorPage.goto();
        await attenuatorPage.verifyPageLoaded();

        // Check horizontal scroll
        await attenuatorPage.assertNoHorizontalScroll();

        // Capture screenshot
        await attenuatorPage.captureScreenshot('03_attenuator', vp.name);
      });
    }
  });

  test.describe('Constructor Studio (/constructor)', () => {
    for (const vp of VIEWPORTS) {
      test(`renders cleanly on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const constructorPage = new ConstructorPage(page);
        await constructorPage.goto();
        await constructorPage.verifyPageLoaded();

        // Check horizontal scroll
        await constructorPage.assertNoHorizontalScroll();

        // Capture screenshot
        await constructorPage.captureScreenshot('04_constructor', vp.name);
      });
    }
  });

  test.describe('Accessibility & Focus Ring Validation', () => {
    test('keyboard navigation and focus rings are visible on presets and inputs', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      const broadbandPage = new BroadbandPage(page);
      await broadbandPage.goto();

      const hPreset = broadbandPage.inputSection.getByRole('button', { name: 'H', exact: true });
      await broadbandPage.verifyA11yFocus(hPreset);

      const wandBtn = broadbandPage.calculateButton;
      if (await wandBtn.isVisible()) {
        await broadbandPage.verifyA11yFocus(wandBtn);
      }
    });
  });
});
