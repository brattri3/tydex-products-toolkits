import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface ContrastEvaluationResult {
  element: string;
  selector: string;
  text: string;
  ratio: number;
  textColor: string;
  bgColor: string;
  fontSize: number;
  fontWeight: number;
  isLarge: boolean;
  passesAA: boolean;
  meetsAAA: boolean;
  requiredAA: number;
  requiredAAA: number;
}

export class HomePage extends BasePage {
  // Hero Section
  readonly heroBadge: Locator;
  readonly heroTitle: Locator;
  readonly heroSubtitle: Locator;
  readonly footerText: Locator;

  // Bento Card 1: Broadband Studio (Featured Hero Card)
  readonly broadbandCard: Locator;
  readonly broadbandTitle: Locator;
  readonly broadbandBadge: Locator;
  readonly broadbandDescription: Locator;
  readonly broadbandLaunchBtn: Locator;
  readonly broadbandTags: Locator;

  // Bento Card 2: Attenuator Studio (Hardware Calibrated Card)
  readonly attenuatorCard: Locator;
  readonly attenuatorTitle: Locator;
  readonly attenuatorBadge: Locator;
  readonly attenuatorDescription: Locator;
  readonly attenuatorLaunchBtn: Locator;
  readonly attenuatorFeatures: Locator;

  // Bento Card 3: Constructor Studio (Optical CAD Card)
  readonly constructorCard: Locator;
  readonly constructorTitle: Locator;
  readonly constructorBadge: Locator;
  readonly constructorDescription: Locator;
  readonly constructorLaunchBtn: Locator;
  readonly constructorFeatures: Locator;

  // Bento Card 4: Platform Technical Strip
  readonly platformStrip: Locator;
  readonly metricCards: Locator;
  readonly metricValues: Locator;
  readonly metricLabels: Locator;

  // Navigation & Theme Controls
  readonly themeToggleBtn: Locator;
  readonly langEnBtn: Locator;
  readonly langRuBtn: Locator;

  constructor(page: Page) {
    super(page);

    // Hero Section
    this.heroBadge = page
      .locator('[data-testid="hero-badge"], [data-testid="landing-badge"]')
      .or(
        page.locator(
          '.inline-flex:has-text("Industrial Polarization Suite"), .inline-flex:has-text("Промышленный комплекс")'
        )
      )
      .first();

    this.heroTitle = page.locator('h1').first();
    this.heroSubtitle = page
      .locator('[data-testid="hero-subtitle"]')
      .or(page.locator('p.max-w-2xl, p.leading-relaxed').first())
      .first();

    this.footerText = page
      .locator('footer, [data-testid="landing-footer"]')
      .or(page.locator('p:has-text("TYDEX Optics"), p:has-text("2026 Edition")'))
      .first();

    // Bento Card 1: Broadband Studio
    this.broadbandCard = page
      .locator('[data-testid="bento-broadband"], [data-testid="bento-broadband-card"]')
      .or(page.locator('.group:has-text("Broadband Studio"), .group:has-text("Широкополосн")'))
      .first();
    this.broadbandTitle = this.broadbandCard.locator('h2, [data-testid="bento-broadband-title"]').first();
    this.broadbandBadge = this.broadbandCard.locator('[data-testid="bento-broadband-badge"], .rounded-full, .badge').first();
    this.broadbandDescription = this.broadbandCard.locator('p').first();
    this.broadbandLaunchBtn = this.broadbandCard.locator('button, [data-testid="bento-broadband-launch"], div:has-text("Launch"), div:has-text("Открыть")').last();
    this.broadbandTags = this.broadbandCard.locator('[data-testid="bento-tag"], .rounded-md, .chip');

    // Bento Card 2: Attenuator Studio
    this.attenuatorCard = page
      .locator('[data-testid="bento-attenuator"], [data-testid="bento-attenuator-card"]')
      .or(page.locator('.group:has-text("Attenuator Studio"), .group:has-text("Аттенюатор")'))
      .first();
    this.attenuatorTitle = this.attenuatorCard.locator('h2, [data-testid="bento-attenuator-title"]').first();
    this.attenuatorBadge = this.attenuatorCard.locator('[data-testid="bento-attenuator-badge"], .rounded-full, .badge').first();
    this.attenuatorDescription = this.attenuatorCard.locator('p').first();
    this.attenuatorLaunchBtn = this.attenuatorCard.locator('button, [data-testid="bento-attenuator-launch"], div:has-text("Launch"), div:has-text("Открыть")').last();
    this.attenuatorFeatures = this.attenuatorCard.locator('[data-testid="bento-feature"], .feature-item');

    // Bento Card 3: Constructor Studio
    this.constructorCard = page
      .locator('[data-testid="bento-constructor"], [data-testid="bento-constructor-card"]')
      .or(page.locator('.group:has-text("Constructor"), .group:has-text("Конструктор")'))
      .first();
    this.constructorTitle = this.constructorCard.locator('h2, [data-testid="bento-constructor-title"]').first();
    this.constructorBadge = this.constructorCard.locator('[data-testid="bento-constructor-badge"], .rounded-full, .badge').first();
    this.constructorDescription = this.constructorCard.locator('p').first();
    this.constructorLaunchBtn = this.constructorCard.locator('button, [data-testid="bento-constructor-launch"], div:has-text("Launch"), div:has-text("Открыть")').last();
    this.constructorFeatures = this.constructorCard.locator('[data-testid="bento-feature"], .feature-item');

    // Bento Card 4: Platform Technical Strip
    this.platformStrip = page
      .locator('[data-testid="bento-platform-strip"], [data-testid="platform-specs-strip"], .bento-strip')
      .first();
    this.metricCards = page.locator('[data-testid="bento-spec-item"], [data-testid="bento-stat-card"]');
    this.metricValues = page.locator('[data-testid="bento-metric-val"], .font-mono');
    this.metricLabels = page.locator('[data-testid="bento-metric-lbl"], [data-testid="bento-metric-sub"]');

    // Header Controls
    this.themeToggleBtn = page
      .locator('header')
      .locator('button')
      .filter({ has: page.locator('svg.lucide-sun, svg.lucide-moon') })
      .first();
    this.langEnBtn = page.locator('header').getByRole('button', { name: /^en$/i }).first();
    this.langRuBtn = page.locator('header').getByRole('button', { name: /^ru$/i }).first();
  }

  async goto() {
    await this.navigate('/');
  }

  async verifyPageLoaded() {
    await expect(this.heroTitle).toBeVisible();
    await expect(this.broadbandCard).toBeVisible();
    await expect(this.attenuatorCard).toBeVisible();
    await expect(this.constructorCard).toBeVisible();
  }

  async openBroadband() {
    await this.broadbandCard.click();
    await this.page.waitForURL(/\/broadband/);
  }

  async openAttenuator() {
    await this.attenuatorCard.click();
    await this.page.waitForURL(/\/attenuator/);
  }

  async openConstructor() {
    await this.constructorCard.click();
    await this.page.waitForURL(/\/constructor/);
  }

  /**
   * Asserts that no horizontal scroll is present on the page.
   * Tolerates 1px for subpixel rounding in various browser zoom/DPI settings.
   */
  override async assertNoHorizontalScroll() {
    await this.page.waitForTimeout(200);

    const info = await this.page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      return {
        scrollWidth: Math.max(doc.scrollWidth, body ? body.scrollWidth : 0),
        clientWidth: doc.clientWidth,
        scrollX: window.scrollX || doc.scrollLeft || 0,
        viewportWidth: window.innerWidth,
      };
    });

    expect(info.scrollX, `Horizontal scroll position must be 0, got ${info.scrollX}`).toBe(0);
    expect(
      info.scrollWidth,
      `Horizontal overflow detected: scrollWidth (${info.scrollWidth}px) exceeds clientWidth (${info.clientWidth}px) for viewport ${info.viewportWidth}px`
    ).toBeLessThanOrEqual(info.clientWidth + 1);
  }

  /**
   * Evaluates WCAG 2.2 contrast ratios for key text elements across the landing page.
   * Uses exact sRGB relative luminance and alpha compositing over parent background layers.
   */
  async evaluateWCAGContrast(): Promise<ContrastEvaluationResult[]> {
    return await this.page.evaluate(() => {
      function parseRgb(colorStr: string): [number, number, number, number] {
        const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!match) return [0, 0, 0, 1];
        return [
          parseInt(match[1], 10),
          parseInt(match[2], 10),
          parseInt(match[3], 10),
          match[4] !== undefined ? parseFloat(match[4]) : 1,
        ];
      }

      function getLuminance(r: number, g: number, b: number): number {
        const [rs, gs, bs] = [r, g, b].map((c) => {
          const cs = c / 255;
          return cs <= 0.04045 ? cs / 12.92 : Math.pow((cs + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      }

      function composite(
        fg: [number, number, number, number],
        bg: [number, number, number, number]
      ): [number, number, number, number] {
        const alpha = fg[3];
        return [
          Math.round(alpha * fg[0] + (1 - alpha) * bg[0]),
          Math.round(alpha * fg[1] + (1 - alpha) * bg[1]),
          Math.round(alpha * fg[2] + (1 - alpha) * bg[2]),
          1,
        ];
      }

      const isDark = document.documentElement.classList.contains('dark');
      const baseBg: [number, number, number, number] = isDark
        ? [11, 17, 30, 1] // midnight-900 (#0B111E)
        : [240, 244, 248, 1]; // dusty-900 (#F0F4F8)

      const targetSelectors = [
        { name: 'Hero Title', sel: 'h1' },
        { name: 'Hero Subtitle', sel: '[data-testid="hero-subtitle"], p.leading-relaxed, p.max-w-2xl' },
        { name: 'Hero Badge', sel: '[data-testid="hero-badge"], .inline-flex.items-center' },
        { name: 'Broadband Card Title', sel: '[data-testid="bento-broadband-title"], [data-testid="bento-broadband"] h2' },
        { name: 'Attenuator Card Title', sel: '[data-testid="bento-attenuator-title"], [data-testid="bento-attenuator"] h2' },
        { name: 'Constructor Card Title', sel: '[data-testid="bento-constructor-title"], [data-testid="bento-constructor"] h2' },
        { name: 'Broadband Card Description', sel: '[data-testid="bento-broadband"] p' },
        { name: 'Attenuator Card Description', sel: '[data-testid="bento-attenuator"] p' },
        { name: 'Constructor Card Description', sel: '[data-testid="bento-constructor"] p' },
        { name: 'Footer Text', sel: '[data-testid="landing-footer"] p, footer p, [data-testid="landing-footer"]' },
      ];

      const results: Array<{
        element: string;
        selector: string;
        text: string;
        ratio: number;
        textColor: string;
        bgColor: string;
        fontSize: number;
        fontWeight: number;
        isLarge: boolean;
        passesAA: boolean;
        meetsAAA: boolean;
        requiredAA: number;
        requiredAAA: number;
      }> = [];

      for (const item of targetSelectors) {
        const el = document.querySelector(item.sel);
        if (!el) continue;

        const style = window.getComputedStyle(el);
        const fg = parseRgb(style.color);

        // Resolve background through parent hierarchy
        let current: Element | null = el;
        const bgStack: [number, number, number, number][] = [];
        while (current) {
          const curStyle = window.getComputedStyle(current);
          const bg = parseRgb(curStyle.backgroundColor);
          if (bg[3] > 0) {
            bgStack.unshift(bg);
          }
          current = current.parentElement;
        }

        let accBg = baseBg;
        for (const layer of bgStack) {
          accBg = composite(layer, accBg);
        }

        const fgComposite = fg[3] < 1 ? composite(fg, accBg) : fg;
        const lumFg = getLuminance(fgComposite[0], fgComposite[1], fgComposite[2]);
        const lumBg = getLuminance(accBg[0], accBg[1], accBg[2]);

        const l1 = Math.max(lumFg, lumBg);
        const l2 = Math.min(lumFg, lumBg);
        const ratio = Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;

        const fontSize = parseFloat(style.fontSize) || 16;
        const fontWeight = parseInt(style.fontWeight, 10) || (style.fontWeight === 'bold' ? 700 : 400);
        const isBold = fontWeight >= 600;
        const isLarge = fontSize >= 24 || (fontSize >= 18.66 && isBold);

        const requiredAA = isLarge ? 3.0 : 4.5;
        const requiredAAA = isLarge ? 4.5 : 7.0;

        results.push({
          element: item.name,
          selector: item.sel,
          text: (el.textContent || '').trim().slice(0, 40),
          ratio,
          textColor: style.color,
          bgColor: `rgb(${accBg[0]}, ${accBg[1]}, ${accBg[2]})`,
          fontSize,
          fontWeight,
          isLarge,
          passesAA: ratio >= requiredAA,
          meetsAAA: ratio >= requiredAAA,
          requiredAA,
          requiredAAA,
        });
      }

      return results;
    });
  }

  /**
   * Toggles theme (Light <-> Dark) via Header button.
   */
  override async toggleTheme() {
    if (await this.themeToggleBtn.isVisible()) {
      await this.themeToggleBtn.click();
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Changes interface language (EN <-> RU).
   */
  override async switchLanguage(lang: 'en' | 'ru') {
    const targetBtn = lang === 'en' ? this.langEnBtn : this.langRuBtn;
    if (await targetBtn.isVisible()) {
      await targetBtn.click();
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Inspects typography on all elements matching a selector to verify monospace & tabular-nums.
   */
  async verifyMonospaceTabular(locator: Locator) {
    const count = await locator.count();
    for (let i = 0; i < count; i++) {
      const styles = await locator.nth(i).evaluate((el) => {
        const s = window.getComputedStyle(el);
        return {
          fontFamily: s.fontFamily,
          fontVariantNumeric: s.fontVariantNumeric,
          fontFeatureSettings: s.fontFeatureSettings,
        };
      });

      const isMono = /mono|consolas|menlo|courier|jetbrains/i.test(styles.fontFamily);
      const isTabular =
        styles.fontVariantNumeric.includes('tabular-nums') ||
        styles.fontFeatureSettings.includes('tnum') ||
        isMono;

      expect(isMono || isTabular, `Element at index ${i} must have monospace or tabular numerals font styling`).toBe(
        true
      );
    }
  }
}
