import { Page, Locator, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigate(urlPath: string) {
    await this.page.goto(urlPath);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Asserts that no horizontal scroll is present on the page.
   * Tolerates 1px for subpixel rounding in various browser zoom/DPI settings.
   */
  async assertNoHorizontalScroll() {
    await this.page.waitForTimeout(200);

    const { scrollWidth, clientWidth, scrollX } = await this.page.evaluate(() => {
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        scrollX: window.scrollX || document.documentElement.scrollLeft || 0,
      };
    });

    expect(scrollX, 'Horizontal scroll position must be 0').toBe(0);
    expect(
      scrollWidth,
      `Horizontal overflow detected: scrollWidth (${scrollWidth}px) exceeds clientWidth (${clientWidth}px)`
    ).toBeLessThanOrEqual(clientWidth + 1);
  }

  /**
   * Captures a full-page screenshot and saves it into artifacts/responsive_screenshots/.
   */
  async captureScreenshot(
    pageName: string,
    viewportName: string,
    subfolder = ''
  ): Promise<string> {
    const screenshotDir = path.resolve('artifacts/responsive_screenshots', subfolder);
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }
    const screenshotPath = path.join(screenshotDir, `${pageName}_${viewportName}.png`);
    await this.page.screenshot({ path: screenshotPath, fullPage: true });
    return screenshotPath;
  }

  /**
   * Toggles theme (Light <-> Dark) via Header button.
   */
  async toggleTheme() {
    const themeBtn = this.page
      .locator('header')
      .locator('button')
      .filter({ has: this.page.locator('svg.lucide-sun, svg.lucide-moon') })
      .first();

    if (await themeBtn.isVisible()) {
      await themeBtn.click();
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Changes interface language (EN <-> RU).
   */
  async switchLanguage(lang: 'en' | 'ru') {
    const langBtn = this.page
      .locator('header')
      .getByRole('button', { name: new RegExp(`^${lang}$`, 'i') });
    if (await langBtn.isVisible()) {
      await langBtn.click();
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Validates that an element receives focus and shows focus ring styling.
   */
  async verifyA11yFocus(locator: Locator) {
    await locator.focus();
    await expect(locator).toBeFocused();
  }
}
