import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class BroadbandPage extends BasePage {
  readonly inputSection: Locator;
  readonly targetSection: Locator;
  readonly calculateButton: Locator;
  readonly recalculateButton: Locator;
  readonly metricsPanel: Locator;
  readonly plotPanel: Locator;
  readonly logPanel: Locator;
  readonly settingsButton: Locator;

  constructor(page: Page) {
    super(page);
    this.inputSection = page.locator('section').first();
    this.targetSection = page.locator('section').nth(1);
    this.modeSelect = page.locator('select').first();
    this.calculateButton = page.getByRole('button', { name: /Find Solution|Magic|Найти решение|btn_calculate/i }).or(
      page.locator('button').filter({ has: page.locator('svg.lucide-wand-2, svg.lucide-wand') })
    ).first();
    this.recalculateButton = page.getByRole('button', { name: /Recalculate|Пересчитать|btn_recalculate/i });
    this.metricsPanel = page.locator('div').filter({ hasText: /Metrics|Метрики/i }).first();
    this.plotPanel = page.locator('.recharts-wrapper').first();
    this.logPanel = page.locator('div').filter({ hasText: /Log Console|Журнал событий/i }).first();
    this.settingsButton = page.getByRole('button', { name: /Settings|Настройки/i });
  }

  async goto() {
    await this.navigate('/broadband');
    // Dismiss any welcome dialog if present
    const getStartedBtn = this.page.getByRole('button', { name: /Get Started|btn_get_started/i });
    if (await getStartedBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await getStartedBtn.click();
    }
  }

  async verifyPageLoaded() {
    await expect(this.page.locator('#root')).toBeAttached();
  }

  async clickInputPreset(name: 'H' | 'V' | '+45°' | 'RCP' | 'LCP') {
    const btn = this.inputSection.getByRole('button', { name, exact: true });
    await expect(btn).toBeVisible();
    await btn.click();
    await this.page.waitForTimeout(200);
  }

  async clickTargetPreset(name: 'H' | 'V' | '+45°' | 'RCP' | 'LCP') {
    const btn = this.targetSection.getByRole('button', { name, exact: true });
    await expect(btn).toBeVisible();
    await btn.click();
    await this.page.waitForTimeout(200);
  }

  async calculate() {
    if (await this.calculateButton.isVisible()) {
      await this.calculateButton.click();
    }
  }

  async switchMobileTab(tab: 'inputs' | 'analysis' | 'logs') {
    const tabBtn = this.page.locator('.lg\\:hidden button').filter({
      hasText: tab === 'inputs' ? /Input State|Входное состояние/i : tab === 'analysis' ? /Spectra|Спектры/i : /LOGS|Журнал/i
    });
    if (await tabBtn.isVisible()) {
      await tabBtn.click();
      await this.page.waitForTimeout(200);
    }
  }

  async switchPlotTab(tab: 'dashboard' | 'advanced' | 'visualization') {
    const tabNameRegex = tab === 'dashboard' ? /Dashboard/i : tab === 'advanced' ? /Physics|Физика/i : /Visualization|Визуализация/i;
    const tabBtn = this.page.getByRole('button', { name: tabNameRegex }).first();
    if (await tabBtn.isVisible()) {
      await tabBtn.click();
      await this.page.waitForTimeout(400);
    }
  }
}
