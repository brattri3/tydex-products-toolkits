import { test } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

test.describe('Capture Landing Page Redesign Gallery with Access Tiers', () => {
  const galleryDir = path.resolve('artifacts/landing_redesign_gallery');

  test.beforeAll(async () => {
    if (!fs.existsSync(galleryDir)) {
      fs.mkdirSync(galleryDir, { recursive: true });
    }
  });

  test('capture all states, access tiers, and request modal', async ({ page }) => {
    // 1. Full HD Dark Mode (1920x1080) in Russian
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Ensure Dark Mode
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    if (!isDark) {
      const themeBtn = page.getByRole('button', { name: /toggle theme|theme/i });
      if (await themeBtn.isVisible()) await themeBtn.click();
      await page.waitForTimeout(300);
    }

    // Switch to RU
    const ruBtn = page.getByRole('button', { name: 'RU', exact: true });
    if (await ruBtn.isVisible()) {
      await ruBtn.click();
      await page.waitForTimeout(300);
    }

    await page.screenshot({ path: path.join(galleryDir, '01_landing_ru_full_dark.png'), fullPage: true });

    // 2. Focused Bento Cards in Dark Mode
    const broadbandCard = page.locator('[data-testid="bento-broadband"]').first();
    if (await broadbandCard.isVisible()) {
      await broadbandCard.screenshot({ path: path.join(galleryDir, '02_bento_broadband_card.png') });
    }

    const attenuatorCard = page.locator('[data-testid="bento-attenuator"]').first();
    if (await attenuatorCard.isVisible()) {
      await attenuatorCard.screenshot({ path: path.join(galleryDir, '03_bento_attenuator_card.png') });
    }

    const constructorCard = page.locator('[data-testid="bento-constructor"]').first();
    if (await constructorCard.isVisible()) {
      await constructorCard.screenshot({ path: path.join(galleryDir, '04_bento_constructor_card.png') });
    }

    const platformStrip = page.locator('[data-testid="bento-platform-strip"]').first();
    if (await platformStrip.isVisible()) {
      await platformStrip.screenshot({ path: path.join(galleryDir, '05_bento_platform_strip.png') });
    }

    // 3. Access Tiers Section (Demo vs Industrial)
    const accessSection = page.locator('[data-testid="bento-access-tiers"]').first();
    if (await accessSection.isVisible()) {
      await accessSection.screenshot({ path: path.join(galleryDir, '06_access_tiers_section.png') });
    }

    // 4. Open Request Access Modal
    const requestBtn = page.getByRole('button', { name: /Запросить промышленный доступ|Request Industrial Access/i }).first();
    if (await requestBtn.isVisible()) {
      await requestBtn.click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(galleryDir, '07_request_access_modal.png'), fullPage: false });

      // Close modal
      const closeBtn = page.locator('button').filter({ has: page.locator('svg.lucide-x') }).first();
      if (await closeBtn.isVisible()) {
        await closeBtn.click();
        await page.waitForTimeout(300);
      }
    }

    // 5. English Full HD Dark Mode
    const enBtn = page.getByRole('button', { name: 'EN', exact: true });
    if (await enBtn.isVisible()) {
      await enBtn.click();
      await page.waitForTimeout(300);
    }
    await page.screenshot({ path: path.join(galleryDir, '08_landing_en_full_dark.png'), fullPage: true });

    // 6. Light Mode
    const themeBtn = page.getByRole('button', { name: /toggle theme|theme/i });
    if (await themeBtn.isVisible()) {
      await themeBtn.click();
      await page.waitForTimeout(300);
    }
    await page.screenshot({ path: path.join(galleryDir, '09_landing_en_light.png'), fullPage: true });
  });
});
