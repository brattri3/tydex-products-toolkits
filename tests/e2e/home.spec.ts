import { test, expect } from '@playwright/test';
import { HomePage } from './pages/HomePage';

test.describe('Command Center Hub Page', () => {
  test('has title, branding, and all three studio launch cards', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();

    // Check document title
    await expect(page).toHaveTitle(/Polarization Toolkit|TYDEX/i);

    // Verify main hub components
    await homePage.verifyPageLoaded();

    // Verify presence of studio cards
    await expect(homePage.broadbandCard).toBeVisible();
    await expect(homePage.attenuatorCard).toBeVisible();
    await expect(homePage.constructorCard).toBeVisible();
  });

  test('navigates from hub to Broadband Studio', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.goto();
    await homePage.openBroadband();
    await expect(page).toHaveURL(/\/broadband/);
  });
});

