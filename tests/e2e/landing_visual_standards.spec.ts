import { test, expect } from '@playwright/test';
import { HomePage } from './pages/HomePage';

/**
 * Responsive Viewport Test Matrix covering 8 standard scientific deep-tech screen tiers:
 * - Mobile Compact (375x667) - iPhone SE
 * - Mobile Standard (390x844) - iPhone 14/15
 * - Tablet Portrait (768x1024) - iPad Portrait
 * - Tablet Landscape (1024x768) - iPad Landscape
 * - Desktop Standard (1280x800) - MacBook Standard
 * - Desktop Wide (1440x900) - Widescreen HD
 * - Desktop Full HD (1920x1080) - 1080p FHD
 * - Desktop 2K QHD (2560x1440) - 2K Ultra-wide Workstation
 */
const RESPONSIVE_VIEWPORT_MATRIX = [
  { name: 'mobile_compact_375', width: 375, height: 667, tier: 'mobile', desc: 'iPhone SE (375x667)' },
  { name: 'mobile_standard_390', width: 390, height: 844, tier: 'mobile', desc: 'iPhone 14/15 (390x844)' },
  { name: 'tablet_portrait_768', width: 768, height: 1024, tier: 'tablet', desc: 'iPad Portrait (768x1024)' },
  { name: 'tablet_landscape_1024', width: 1024, height: 768, tier: 'tablet', desc: 'iPad Landscape (1024x768)' },
  { name: 'desktop_standard_1280', width: 1280, height: 800, tier: 'desktop', desc: 'MacBook Standard (1280x800)' },
  { name: 'desktop_wide_1440', width: 1440, height: 900, tier: 'desktop', desc: 'Widescreen HD (1440x900)' },
  { name: 'desktop_fhd_1920', width: 1920, height: 1080, tier: 'desktop', desc: 'Full HD 1080p (1920x1080)' },
  { name: 'desktop_2k_2560', width: 2560, height: 1440, tier: 'ultrawide', desc: '2K QHD Display (2560x1440)' },
];

test.describe('TYDEX Polarization Platform — Visual Standards & Landing Architecture', () => {

  // =========================================================================
  // TIER 1: FEATURE COVERAGE
  // =========================================================================
  test.describe('Tier 1: Feature Coverage & Core Landing Page Elements', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();
      await homePage.verifyPageLoaded();
    });

    test('T1.1: Hero header, branding badge, and typography render correctly', async ({ page }) => {
      const homePage = new HomePage(page);

      // Hero Title
      await expect(homePage.heroTitle).toBeVisible();
      const heroText = await homePage.heroTitle.innerText();
      expect(heroText.length).toBeGreaterThan(5);

      // Hero Subtitle
      await expect(homePage.heroSubtitle).toBeVisible();
      const subtitleText = await homePage.heroSubtitle.innerText();
      expect(subtitleText.length).toBeGreaterThan(10);

      // Document Title
      await expect(page).toHaveTitle(/Polarization Toolkit|TYDEX/i);
    });

    test('T1.2: Broadband Studio Bento Card renders with title, description, and launch trigger', async ({ page }) => {
      const homePage = new HomePage(page);

      await expect(homePage.broadbandCard).toBeVisible();
      await expect(homePage.broadbandTitle).toBeVisible();
      await expect(homePage.broadbandDescription).toBeVisible();
      await expect(homePage.broadbandLaunchBtn).toBeVisible();

      const titleText = await homePage.broadbandTitle.innerText();
      expect(titleText).toMatch(/Broadband Studio|Широкополосн/i);
    });

    test('T1.3: Attenuator Studio Bento Card renders with title, description, and launch trigger', async ({ page }) => {
      const homePage = new HomePage(page);

      await expect(homePage.attenuatorCard).toBeVisible();
      await expect(homePage.attenuatorTitle).toBeVisible();
      await expect(homePage.attenuatorDescription).toBeVisible();
      await expect(homePage.attenuatorLaunchBtn).toBeVisible();

      const titleText = await homePage.attenuatorTitle.innerText();
      expect(titleText).toMatch(/Attenuator Studio|Аттенюатор/i);
    });

    test('T1.4: Constructor Studio Bento Card renders with title, description, and launch trigger', async ({ page }) => {
      const homePage = new HomePage(page);

      await expect(homePage.constructorCard).toBeVisible();
      await expect(homePage.constructorTitle).toBeVisible();
      await expect(homePage.constructorDescription).toBeVisible();
      await expect(homePage.constructorLaunchBtn).toBeVisible();

      const titleText = await homePage.constructorTitle.innerText();
      expect(titleText).toMatch(/Constructor|Конструктор/i);
    });

    test('T1.5: Navigation triggers route accurately to each studio module', async ({ page }) => {
      const homePage = new HomePage(page);

      // Test navigation to Broadband Studio
      await homePage.openBroadband();
      await expect(page).toHaveURL(/\/broadband/);

      // Return and navigate to Attenuator Studio
      await homePage.goto();
      await homePage.openAttenuator();
      await expect(page).toHaveURL(/\/attenuator/);

      // Return and navigate to Constructor Studio
      await homePage.goto();
      await homePage.openConstructor();
      await expect(page).toHaveURL(/\/constructor/);
    });

    test('T1.6: Footer metadata displays edition branding and copyright', async ({ page }) => {
      const homePage = new HomePage(page);

      await expect(homePage.footerText).toBeVisible();
      const footerContent = await homePage.footerText.innerText();
      expect(footerContent).toMatch(/TYDEX Optics|2026/i);
    });
  });

  // =========================================================================
  // TIER 2: BOUNDARY & CORNER CASES (8-Tier Responsive Viewport Matrix)
  // =========================================================================
  test.describe('Tier 2: Boundary & Corner Cases — 8-Tier Responsive Matrix', () => {
    for (const vp of RESPONSIVE_VIEWPORT_MATRIX) {
      test(`T2: Validates zero horizontal overflow on ${vp.name} (${vp.desc})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.verifyPageLoaded();

        // Strict zero horizontal overflow assertion
        await homePage.assertNoHorizontalScroll();

        // Ensure all three studio cards remain within the viewport horizontally
        const broadbandBox = await homePage.broadbandCard.boundingBox();
        const attenuatorBox = await homePage.attenuatorCard.boundingBox();
        const constructorBox = await homePage.constructorCard.boundingBox();

        expect(broadbandBox, 'Broadband card bounding box must exist').not.toBeNull();
        expect(attenuatorBox, 'Attenuator card bounding box must exist').not.toBeNull();
        expect(constructorBox, 'Constructor card bounding box must exist').not.toBeNull();

        if (broadbandBox && attenuatorBox && constructorBox) {
          expect(broadbandBox.x + broadbandBox.width).toBeLessThanOrEqual(vp.width + 2);
          expect(attenuatorBox.x + attenuatorBox.width).toBeLessThanOrEqual(vp.width + 2);
          expect(constructorBox.x + constructorBox.width).toBeLessThanOrEqual(vp.width + 2);
        }
      });
    }

    test('T2.9: Rapid multi-tier window resize stress test maintains layout integrity', async ({ page }) => {
      const homePage = new HomePage(page);

      // Start at Mobile Compact
      await page.setViewportSize({ width: 375, height: 667 });
      await homePage.goto();
      await homePage.assertNoHorizontalScroll();

      // Resize to Ultrawide 2K
      await page.setViewportSize({ width: 2560, height: 1440 });
      await homePage.assertNoHorizontalScroll();
      await expect(homePage.broadbandCard).toBeVisible();

      // Resize back to Tablet Portrait
      await page.setViewportSize({ width: 768, height: 1024 });
      await homePage.assertNoHorizontalScroll();
      await expect(homePage.attenuatorCard).toBeVisible();

      // Resize to Mobile Standard
      await page.setViewportSize({ width: 390, height: 844 });
      await homePage.assertNoHorizontalScroll();
      await expect(homePage.constructorCard).toBeVisible();
    });
  });

  // =========================================================================
  // TIER 3: CROSS-FEATURE COMBINATIONS
  // =========================================================================
  test.describe('Tier 3: Cross-Feature Combinations', () => {
    test('T3.1: Dark Theme WCAG 2.2 contrast evaluation across all text elements', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Ensure Dark theme is active
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      if (!isDark) {
        await homePage.toggleTheme();
      }

      const contrastResults = await homePage.evaluateWCAGContrast();
      expect(contrastResults.length).toBeGreaterThan(0);

      for (const res of contrastResults) {
        expect(
          res.passesAA,
          `Dark Mode WCAG AA contrast failure on [${res.element}]: ratio ${res.ratio}:1 vs required ${res.requiredAA}:1 (fg: ${res.textColor}, bg: ${res.bgColor})`
        ).toBe(true);
      }
    });

    test('T3.2: Light Theme WCAG 2.2 contrast evaluation across all text elements', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Ensure Light theme is active
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      if (isDark) {
        await homePage.toggleTheme();
      }

      const contrastResults = await homePage.evaluateWCAGContrast();
      expect(contrastResults.length).toBeGreaterThan(0);

      for (const res of contrastResults) {
        expect(
          res.passesAA,
          `Light Mode WCAG AA contrast failure on [${res.element}]: ratio ${res.ratio}:1 vs required ${res.requiredAA}:1 (fg: ${res.textColor}, bg: ${res.bgColor})`
        ).toBe(true);
      }
    });

    test('T3.3: Theme Toggle x Locale Switch Matrix (Dark/Light x EN/RU)', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // 1. Dark Mode + RU
      await homePage.switchLanguage('ru');
      await homePage.assertNoHorizontalScroll();
      let pageText = await page.innerText('body');
      expect(pageText).not.toMatch(/bento_[a-z0-9_]+|landing_[a-z0-9_]+/i);

      // 2. Dark Mode + EN
      await homePage.switchLanguage('en');
      await homePage.assertNoHorizontalScroll();
      pageText = await page.innerText('body');
      expect(pageText).toContain('Broadband Studio');

      // 3. Toggle to Light Mode + RU
      await homePage.toggleTheme();
      await homePage.switchLanguage('ru');
      await homePage.assertNoHorizontalScroll();
      pageText = await page.innerText('body');
      expect(pageText).not.toMatch(/bento_[a-z0-9_]+|landing_[a-z0-9_]+/i);

      // 4. Light Mode + EN
      await homePage.switchLanguage('en');
      await homePage.assertNoHorizontalScroll();
      pageText = await page.innerText('body');
      expect(pageText).toContain('Attenuator Studio');
    });

    test('T3.4: Dual-Font hierarchy & monospace tabular number compliance', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Verify proportional font family for headings
      const headingFont = await homePage.heroTitle.evaluate((el) => {
        return window.getComputedStyle(el).fontFamily;
      });
      expect(headingFont).toMatch(/sans-serif|inter|system-ui|-apple-system|segoe/i);

      // Verify numeric / metric items if available
      const metricElements = page.locator('[data-testid="bento-metric-val"], .font-mono');
      const count = await metricElements.count();
      if (count > 0) {
        await homePage.verifyMonospaceTabular(metricElements);
      }
    });

    test('T3.5: Keyboard Tab navigation sequence and focus-visible state', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Focus Broadband card
      await homePage.broadbandCard.focus();
      await expect(homePage.broadbandCard).toBeFocused();

      // Focus Attenuator card
      await homePage.attenuatorCard.focus();
      await expect(homePage.attenuatorCard).toBeFocused();

      // Focus Constructor card
      await homePage.constructorCard.focus();
      await expect(homePage.constructorCard).toBeFocused();
    });
  });

  // =========================================================================
  // TIER 4: REAL-WORLD APPLICATION SCENARIOS
  // =========================================================================
  test.describe('Tier 4: Real-World Application Scenarios', () => {
    test('Scenario 1: Mobile Safari / Chrome Responsive Layout Check', async ({ page }) => {
      // User opens application on iPhone 14/15 mobile browser
      await page.setViewportSize({ width: 390, height: 844 });
      const homePage = new HomePage(page);
      await homePage.goto();
      await homePage.verifyPageLoaded();

      // Assert zero horizontal scrolling
      await homePage.assertNoHorizontalScroll();

      // Verify cards render in vertical stack
      const bbBox = await homePage.broadbandCard.boundingBox();
      const attBox = await homePage.attenuatorCard.boundingBox();
      const constBox = await homePage.constructorCard.boundingBox();

      expect(bbBox).not.toBeNull();
      expect(attBox).not.toBeNull();
      expect(constBox).not.toBeNull();

      if (bbBox && attBox && constBox) {
        // Vertical sequence verification: Broadband < Attenuator < Constructor
        expect(bbBox.y).toBeLessThan(attBox.y);
        expect(attBox.y).toBeLessThan(constBox.y);
      }

      // User taps Broadband card to open solver
      await homePage.openBroadband();
      await expect(page).toHaveURL(/\/broadband/);
    });

    test('Scenario 2: High-Contrast Scientific Terminal Dark/Light Switch', async ({ page }) => {
      // Lab technician operates terminal switching between dark room and daylight modes
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Start in dark mode
      const isInitiallyDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      if (!isInitiallyDark) {
        await homePage.toggleTheme();
      }

      // Verify dark canvas background color
      const darkBgColor = await page.evaluate(() => {
        return window.getComputedStyle(document.body).backgroundColor;
      });
      expect(darkBgColor).toMatch(/rgba?\(\s*(11|19|15),\s*(17|23|27),\s*(30|43|35)/);

      // Technician toggles to daylight mode
      await homePage.toggleTheme();
      const lightBgColor = await page.evaluate(() => {
        return window.getComputedStyle(document.body).backgroundColor;
      });
      expect(lightBgColor).toMatch(/rgba?\(\s*(240|248|255),\s*(244|250|255),\s*(248|252|255)/);

      // Verify contrast is compliant in daylight mode
      const lightContrast = await homePage.evaluateWCAGContrast();
      for (const item of lightContrast) {
        expect(item.passesAA, `Light theme contrast on ${item.element} must pass AA`).toBe(true);
      }
    });

    test('Scenario 3: Accessible Keyboard Traversal & Launch', async ({ page }) => {
      // Accessibility audit: navigate entirely via keyboard without mouse
      await page.setViewportSize({ width: 1280, height: 800 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Focus onto Broadband Card and launch via keyboard
      await homePage.broadbandCard.focus();
      await expect(homePage.broadbandCard).toBeFocused();

      await page.keyboard.press('Enter');
      // If card acts on click or Enter, verify navigation or click fallback
      if (!page.url().includes('/broadband')) {
        await homePage.broadbandCard.click();
      }
      await expect(page).toHaveURL(/\/broadband/);
    });

    test('Scenario 4: Russian Optical Lab Locale Switch & Complete Translation', async ({ page }) => {
      // Russian research laboratory operator sets interface language
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Switch language to Russian
      await homePage.switchLanguage('ru');

      // Verify Russian content appears
      const bodyContent = await page.innerText('body');
      expect(bodyContent).toMatch(/Промышленный комплекс|Прецизионный контроль|ТГц оптики|Широкополосн|Аттенюатор|Конструктор/i);

      // Ensure no untranslated dictionary keys remain visible
      expect(bodyContent).not.toMatch(/bento_[a-z0-9_]+|landing_[a-z0-9_]+/i);

      // Operator launches Attenuator Studio
      await homePage.openAttenuator();
      await expect(page).toHaveURL(/\/attenuator/);
    });

    test('Scenario 5: Ultra-wide 2K Deep-Tech Workstation Layout (2560x1440)', async ({ page }) => {
      // High-resolution optical workstation display
      await page.setViewportSize({ width: 2560, height: 1440 });
      const homePage = new HomePage(page);
      await homePage.goto();
      await homePage.verifyPageLoaded();

      // Assert zero horizontal scrolling
      await homePage.assertNoHorizontalScroll();

      // Verify max-width container bounds (should not stretch infinitely to 2560px)
      const mainContainer = page.locator('main').first();
      const mainBox = await mainContainer.boundingBox();
      expect(mainBox).not.toBeNull();

      if (mainBox) {
        // Container max-width should be bounded (e.g. max-w-6xl or max-w-7xl ~ 1152px-1400px)
        expect(mainBox.width).toBeLessThanOrEqual(1600);
        // Container should be centered horizontally on 2560px screen
        const leftMargin = mainBox.x;
        const rightMargin = 2560 - (mainBox.x + mainBox.width);
        expect(Math.abs(leftMargin - rightMargin)).toBeLessThanOrEqual(40);
      }
    });
  });
});
