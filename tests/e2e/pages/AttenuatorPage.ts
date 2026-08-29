import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class AttenuatorPage extends BasePage {
  readonly mainContainer: Locator;
  readonly applyOptimizerButton: Locator;
  readonly applyDirectButton: Locator;
  readonly mobileTabs: Locator;
  readonly headerSettingsButton: Locator;
  readonly analysisDashboard: Locator;

  constructor(page: Page) {
    super(page);
    this.mainContainer = page.locator('main');
    this.applyOptimizerButton = page.getByRole('button', { name: /Calculate Optimizer|Рассчитать углы/i });
    this.applyDirectButton = page.getByRole('button', { name: /Direct Calculation|Прямой расчет/i });
    this.mobileTabs = page.locator('.lg\\:hidden').first();
    this.headerSettingsButton = page.locator('header button').filter({ has: page.locator('svg.lucide-settings') });
    this.analysisDashboard = page.locator('div').filter({ hasText: /Calibrated Status|Output Beam State/i }).first();
  }

  async goto() {
    await this.navigate('/attenuator');
  }

  async verifyPageLoaded() {
    await expect(this.mainContainer).toBeVisible();
    await expect(this.analysisDashboard).toBeVisible({ timeout: 10000 });
  }

  async switchMobileTab(tab: 'input' | 'analysis' | 'direct' | 'passport') {
    const tabRegex =
      tab === 'input'
        ? /Input|Инпут/i
        : tab === 'analysis'
          ? /Analysis|Анализ/i
          : tab === 'direct'
            ? /Direct Task|Прямая задача/i
            : /Passport|Паспорт/i;

    const btn = this.page.locator('.lg\\:hidden button').filter({ hasText: tabRegex });
    if (await btn.isVisible()) {
      await btn.click();
      await this.page.waitForTimeout(200);
    }
  }

  async switchDesktopTab(tab: 'analysis' | 'direct' | 'passport') {
    const tabRegex =
      tab === 'analysis'
        ? /Analysis|Анализ/i
        : tab === 'direct'
          ? /Direct Task|Прямая задача/i
          : /Passport|Паспорт/i;

    const btn = this.page.locator('.hidden.lg\\:block button').filter({ hasText: tabRegex });
    if (await btn.isVisible()) {
      await btn.click();
      await this.page.waitForTimeout(200);
    }
  }
}
