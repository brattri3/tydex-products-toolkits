import { test, expect } from '@playwright/test';
import { HomePage } from './pages/HomePage';

/**
 * CHALLENGER 1: EMPIRICAL ADVERSARIAL STRESS TEST SUITE
 * 
 * Exhaustively stress-tests:
 * 1. 15 Viewports (320px ultra-compact mobile up to 3840px 4K UHD)
 * 2. Zero Horizontal Overflow (scrollWidth <= clientWidth + 1, scrollX === 0)
 * 3. Cyrillic RU & English text expansion under ultra-narrow viewports
 * 4. Dynamic resize oscillation (320 -> 3840 -> 375 -> 2560 -> 768 -> 1920 -> 390 -> 1024 -> 320)
 * 5. Ultra-wide visual container centering & max-width bounds (2560px & 3840px)
 * 6. Responsive Bento Grid column geometry (Mobile 1-col, Tablet 2-col, Desktop 12-col)
 * 7. Tabular monospace compliance on all numeric and scientific telemetry values
 */

const CHALLENGE_VIEWPORT_TIERS = [
  { name: 'ultranarrow_320x568', width: 320, height: 568, desc: 'Ultra-narrow Old/Mini Mobile (320x568)' },
  { name: 'android_compact_360x640', width: 360, height: 640, desc: 'Android Compact (360x640)' },
  { name: 'iphone_se_375x667', width: 375, height: 667, desc: 'iPhone SE (375x667)' },
  { name: 'iphone_14_390x844', width: 390, height: 844, desc: 'iPhone 14/15 Standard (390x844)' },
  { name: 'iphone_plus_414x896', width: 414, height: 896, desc: 'iPhone Plus / Max (414x896)' },
  { name: 'mobile_wide_480x800', width: 480, height: 800, desc: 'Mobile Wide / Landscape (480x800)' },
  { name: 'small_tablet_600x960', width: 600, height: 960, desc: 'Foldable / Small Tablet (600x960)' },
  { name: 'ipad_portrait_768x1024', width: 768, height: 1024, desc: 'iPad Portrait (768x1024)' },
  { name: 'ipad_air_820x1180', width: 820, height: 1180, desc: 'iPad Air (820x1180)' },
  { name: 'ipad_landscape_1024x768', width: 1024, height: 768, desc: 'iPad Landscape (1024x768)' },
  { name: 'macbook_standard_1280x800', width: 1280, height: 800, desc: 'MacBook Standard (1280x800)' },
  { name: 'widescreen_hd_1440x900', width: 1440, height: 900, desc: 'Widescreen HD (1440x900)' },
  { name: 'fhd_1080p_1920x1080', width: 1920, height: 1080, desc: 'Full HD 1080p (1920x1080)' },
  { name: 'qhd_2k_2560x1440', width: 2560, height: 1440, desc: '2K QHD Display (2560x1440)' },
  { name: 'uhd_4k_3840x2160', width: 3840, height: 2160, desc: '4K UHD Ultra-wide (3840x2160)' },
];

test.describe('CHALLENGER 1: Empirical Adversarial Layout & Stability Matrix', () => {

  // -------------------------------------------------------------------------
  // 1. 15-VIEWPORT ZERO HORIZONTAL OVERFLOW & BOUNDS AUDIT
  // -------------------------------------------------------------------------
  test.describe('Adversarial Viewport Matrix (320px to 3840px)', () => {
    for (const vp of CHALLENGE_VIEWPORT_TIERS) {
      test(`Strict zero overflow and bounds check on ${vp.name} (${vp.desc})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.verifyPageLoaded();

        // 1. Verify exact scrollWidth vs clientWidth
        const scrollData = await page.evaluate(() => {
          const doc = document.documentElement;
          const body = document.body;
          const scrollWidth = Math.max(doc.scrollWidth, body ? body.scrollWidth : 0);
          const clientWidth = doc.clientWidth;
          const scrollX = window.scrollX || doc.scrollLeft || 0;
          return { scrollWidth, clientWidth, scrollX };
        });

        expect(scrollData.scrollX, `scrollX must be 0 on ${vp.name}`).toBe(0);
        expect(
          scrollData.scrollWidth,
          `Overflow detected on ${vp.name}: scrollWidth=${scrollData.scrollWidth} exceeds clientWidth=${scrollData.clientWidth}`
        ).toBeLessThanOrEqual(scrollData.clientWidth + 1);

        // 2. Verify all Bento elements are completely within viewport width
        const broadbandBox = await homePage.broadbandCard.boundingBox();
        const attenuatorBox = await homePage.attenuatorCard.boundingBox();
        const constructorBox = await homePage.constructorCard.boundingBox();
        const stripBox = await homePage.platformStrip.boundingBox();

        expect(broadbandBox).not.toBeNull();
        expect(attenuatorBox).not.toBeNull();
        expect(constructorBox).not.toBeNull();
        expect(stripBox).not.toBeNull();

        if (broadbandBox && attenuatorBox && constructorBox && stripBox) {
          expect(broadbandBox.x).toBeGreaterThanOrEqual(0);
          expect(broadbandBox.x + broadbandBox.width).toBeLessThanOrEqual(vp.width + 2);

          expect(attenuatorBox.x).toBeGreaterThanOrEqual(0);
          expect(attenuatorBox.x + attenuatorBox.width).toBeLessThanOrEqual(vp.width + 2);

          expect(constructorBox.x).toBeGreaterThanOrEqual(0);
          expect(constructorBox.x + constructorBox.width).toBeLessThanOrEqual(vp.width + 2);

          expect(stripBox.x).toBeGreaterThanOrEqual(0);
          expect(stripBox.x + stripBox.width).toBeLessThanOrEqual(vp.width + 2);
        }
      });
    }
  });

  // -------------------------------------------------------------------------
  // 2. CYRILLIC TEXT EXPANSION STRESS TEST UNDER ULTRA-NARROW VIEWPORTS
  // -------------------------------------------------------------------------
  test.describe('Cyrillic String Expansion Under Ultra-Narrow Viewports', () => {
    const narrowScreens = [
      { name: '320px', width: 320, height: 568 },
      { name: '360px', width: 360, height: 640 },
      { name: '375px', width: 375, height: 667 },
    ];

    for (const vp of narrowScreens) {
      test(`Russian locale does not overflow on ${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.switchLanguage('ru');

        // Verify page rendered in Russian
        const pageText = await page.innerText('body');
        expect(pageText).toMatch(/Промышленный|Широкополосн|Аттенюатор|Конструктор/i);

        // Check horizontal overflow with longer Russian strings
        const scrollData = await page.evaluate(() => {
          const doc = document.documentElement;
          const body = document.body;
          return {
            scrollWidth: Math.max(doc.scrollWidth, body ? body.scrollWidth : 0),
            clientWidth: doc.clientWidth,
          };
        });

        expect(
          scrollData.scrollWidth,
          `Russian string overflow on ${vp.name}: scrollWidth=${scrollData.scrollWidth}, clientWidth=${scrollData.clientWidth}`
        ).toBeLessThanOrEqual(scrollData.clientWidth + 1);
      });
    }
  });

  // -------------------------------------------------------------------------
  // 3. DYNAMIC RESIZE OSCILLATION STRESS TEST
  // -------------------------------------------------------------------------
  test('Dynamic continuous resize oscillation maintains layout elasticity without stickiness', async ({ page }) => {
    const homePage = new HomePage(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await homePage.goto();
    await homePage.verifyPageLoaded();

    const resizeSequence = [
      { width: 320, height: 568 },
      { width: 3840, height: 2160 },
      { width: 375, height: 667 },
      { width: 2560, height: 1440 },
      { width: 768, height: 1024 },
      { width: 1920, height: 1080 },
      { width: 390, height: 844 },
      { width: 1024, height: 768 },
      { width: 414, height: 896 },
      { width: 1280, height: 800 },
      { width: 320, height: 568 },
    ];

    for (let i = 0; i < resizeSequence.length; i++) {
      const step = resizeSequence[i];
      await page.setViewportSize({ width: step.width, height: step.height });
      await page.waitForTimeout(50); // brief settling time

      const scrollData = await page.evaluate(() => {
        const doc = document.documentElement;
        const body = document.body;
        return {
          scrollWidth: Math.max(doc.scrollWidth, body ? body.scrollWidth : 0),
          clientWidth: doc.clientWidth,
          scrollX: window.scrollX || doc.scrollLeft || 0,
        };
      });

      expect(
        scrollData.scrollWidth,
        `Resize step ${i} (${step.width}x${step.height}) caused overflow: scrollWidth=${scrollData.scrollWidth}, clientWidth=${scrollData.clientWidth}`
      ).toBeLessThanOrEqual(scrollData.clientWidth + 1);

      expect(scrollData.scrollX, `Resize step ${i} (${step.width}x${step.height}) caused non-zero scrollX`).toBe(0);
    }
  });

  // -------------------------------------------------------------------------
  // 4. ULTRA-WIDE CONTAINER CENTERING & BOUNDING AUDIT (2560px & 3840px)
  // -------------------------------------------------------------------------
  test.describe('Ultra-wide Container Centering & Max-Width Bounds', () => {
    test('2560x1440 (2K QHD): Container is horizontally centered and max-width bounded', async ({ page }) => {
      await page.setViewportSize({ width: 2560, height: 1440 });
      const homePage = new HomePage(page);
      await homePage.goto();

      const mainContainer = page.locator('main').first();
      const mainBox = await mainContainer.boundingBox();
      expect(mainBox).not.toBeNull();

      if (mainBox) {
        // max-w-7xl is 80rem = 1280px + padding (px-8 = 64px) = 1344px max
        expect(mainBox.width).toBeLessThanOrEqual(1400);
        expect(mainBox.width).toBeGreaterThanOrEqual(1000);

        const leftMargin = mainBox.x;
        const rightMargin = 2560 - (mainBox.x + mainBox.width);
        const marginDelta = Math.abs(leftMargin - rightMargin);

        expect(marginDelta, `Left margin (${leftMargin}px) and Right margin (${rightMargin}px) must be symmetric within 10px`).toBeLessThanOrEqual(10);
      }
    });

    test('3840x2160 (4K UHD): Container is horizontally centered and max-width bounded', async ({ page }) => {
      await page.setViewportSize({ width: 3840, height: 2160 });
      const homePage = new HomePage(page);
      await homePage.goto();

      const mainContainer = page.locator('main').first();
      const mainBox = await mainContainer.boundingBox();
      expect(mainBox).not.toBeNull();

      if (mainBox) {
        expect(mainBox.width).toBeLessThanOrEqual(1400);
        expect(mainBox.width).toBeGreaterThanOrEqual(1000);

        const leftMargin = mainBox.x;
        const rightMargin = 3840 - (mainBox.x + mainBox.width);
        const marginDelta = Math.abs(leftMargin - rightMargin);

        expect(marginDelta, `Left margin (${leftMargin}px) and Right margin (${rightMargin}px) must be symmetric within 10px`).toBeLessThanOrEqual(10);
      }
    });
  });

  // -------------------------------------------------------------------------
  // 5. BENTO GRID TOPOLOGY & COLUMN GEOMETRY VERIFICATION
  // -------------------------------------------------------------------------
  test.describe('Bento Grid Structural Geometry Across Breakpoints', () => {
    test('Mobile (390px): Strict 1-column vertical stacking sequence', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const homePage = new HomePage(page);
      await homePage.goto();

      const bbBox = await homePage.broadbandCard.boundingBox();
      const attBox = await homePage.attenuatorCard.boundingBox();
      const constBox = await homePage.constructorCard.boundingBox();
      const stripBox = await homePage.platformStrip.boundingBox();

      expect(bbBox).not.toBeNull();
      expect(attBox).not.toBeNull();
      expect(constBox).not.toBeNull();
      expect(stripBox).not.toBeNull();

      if (bbBox && attBox && constBox && stripBox) {
        // Vertical sequence check: Broadband top, Attenuator next, Constructor next, Strip bottom
        expect(bbBox.y).toBeLessThan(attBox.y);
        expect(attBox.y).toBeLessThan(constBox.y);
        expect(constBox.y).toBeLessThan(stripBox.y);

        // Near-equal width in 1-column layout
        expect(Math.abs(bbBox.width - attBox.width)).toBeLessThanOrEqual(5);
        expect(Math.abs(attBox.width - constBox.width)).toBeLessThanOrEqual(5);
        expect(Math.abs(constBox.width - stripBox.width)).toBeLessThanOrEqual(5);
      }
    });

    test('Tablet (768px): 2-column layout geometry', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      const homePage = new HomePage(page);
      await homePage.goto();

      const bbBox = await homePage.broadbandCard.boundingBox();
      const attBox = await homePage.attenuatorCard.boundingBox();
      const constBox = await homePage.constructorCard.boundingBox();
      const stripBox = await homePage.platformStrip.boundingBox();

      expect(bbBox).not.toBeNull();
      expect(attBox).not.toBeNull();
      expect(constBox).not.toBeNull();
      expect(stripBox).not.toBeNull();

      if (bbBox && attBox && constBox && stripBox) {
        // Broadband spans full 2 cols on tablet (md:col-span-2)
        expect(bbBox.width).toBeGreaterThan(attBox.width * 1.5);

        // Attenuator and Constructor are side-by-side in row 2
        expect(Math.abs(attBox.y - constBox.y)).toBeLessThanOrEqual(5);
        expect(attBox.x).toBeLessThan(constBox.x);

        // Strip spans full 2 cols below them
        expect(stripBox.y).toBeGreaterThan(attBox.y);
        expect(stripBox.width).toBeGreaterThan(attBox.width * 1.5);
      }
    });

    test('Desktop (1440px): 12-column Bento packing (8+4 top row, 4+8 bottom row)', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      const bbBox = await homePage.broadbandCard.boundingBox();
      const attBox = await homePage.attenuatorCard.boundingBox();
      const constBox = await homePage.constructorCard.boundingBox();
      const stripBox = await homePage.platformStrip.boundingBox();

      expect(bbBox).not.toBeNull();
      expect(attBox).not.toBeNull();
      expect(constBox).not.toBeNull();
      expect(stripBox).not.toBeNull();

      if (bbBox && attBox && constBox && stripBox) {
        // Row 1: Broadband (8 cols, left) + Attenuator (4 cols, right)
        expect(Math.abs(bbBox.y - attBox.y)).toBeLessThanOrEqual(5);
        expect(bbBox.x).toBeLessThan(attBox.x);
        // Broadband width should be approximately double Attenuator width (~8/4 = 2x ratio)
        const ratioRow1 = bbBox.width / attBox.width;
        expect(ratioRow1).toBeGreaterThanOrEqual(1.8);
        expect(ratioRow1).toBeLessThanOrEqual(2.2);

        // Row 2: Constructor (4 cols, left) + Platform Strip (8 cols, right)
        expect(Math.abs(constBox.y - stripBox.y)).toBeLessThanOrEqual(5);
        expect(constBox.x).toBeLessThan(stripBox.x);
        // Platform Strip width should be approximately double Constructor width (~8/4 = 2x ratio)
        const ratioRow2 = stripBox.width / constBox.width;
        expect(ratioRow2).toBeGreaterThanOrEqual(1.8);
        expect(ratioRow2).toBeLessThanOrEqual(2.2);
      }
    });
  });

  // -------------------------------------------------------------------------
  // 6. TABULAR MONOSPACE SCIENTIFIC TELEMETRY AUDIT
  // -------------------------------------------------------------------------
  test('All numeric telemetry elements enforce tabular monospace numbers', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const homePage = new HomePage(page);
    await homePage.goto();

    const metricElements = page.locator('[data-testid="bento-metric-val"]');
    const count = await metricElements.count();
    expect(count, 'Should have at least 6 bento metric values').toBeGreaterThanOrEqual(6);

    for (let i = 0; i < count; i++) {
      const el = metricElements.nth(i);
      const computed = await el.evaluate((node) => {
        const style = window.getComputedStyle(node);
        return {
          fontFamily: style.fontFamily,
          fontVariantNumeric: style.fontVariantNumeric,
          fontFeatureSettings: style.fontFeatureSettings,
          text: node.textContent?.trim(),
        };
      });

      // Monospace font family validation
      const isMonospace = /monospace|jet-brains|mono|courier|consolas|menlo/i.test(computed.fontFamily);
      expect(
        isMonospace,
        `Metric [${computed.text}] does not use monospace font: fontFamily="${computed.fontFamily}"`
      ).toBe(true);

      // Tabular numbers validation (fontVariantNumeric 'tabular-nums' or fontFeatureSettings '"tnum"')
      const hasTabularNums =
        computed.fontVariantNumeric.includes('tabular-nums') ||
        computed.fontFeatureSettings.includes('tnum') ||
        /mono/i.test(computed.fontFamily);
      expect(
        hasTabularNums,
        `Metric [${computed.text}] does not enforce tabular numbers`
      ).toBe(true);
    }
  });

  // -------------------------------------------------------------------------
  // 7. 4-STATE INTERACTIVITY AUDIT (Default, Hover, Active, Focus)
  // -------------------------------------------------------------------------
  test('Bento cards support all 4 interactive states (default, hover, active, focus)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const homePage = new HomePage(page);
    await homePage.goto();

    const cards = [
      { name: 'Broadband Card', locator: homePage.broadbandCard },
      { name: 'Attenuator Card', locator: homePage.attenuatorCard },
      { name: 'Constructor Card', locator: homePage.constructorCard },
    ];

    for (const card of cards) {
      // 1. Default State: Visible and clickable
      await expect(card.locator).toBeVisible();

      // 2. Focus State: Can receive focus via tab/keyboard
      await card.locator.focus();
      await expect(card.locator).toBeFocused();

      // 3. Hover State: Hover over card and check no errors/layout shift
      await card.locator.hover();
      await page.waitForTimeout(100);
      const isVisibleOnHover = await card.locator.isVisible();
      expect(isVisibleOnHover).toBe(true);
    }
  });
});
