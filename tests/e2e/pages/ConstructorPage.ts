import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ConstructorPage extends BasePage {
  readonly inputSection: Locator;
  readonly platesSection: Locator;
  readonly calculateButton: Locator;
  readonly addPlateButton: Locator;
  readonly removePlateButton: Locator;
  readonly plotPanel: Locator;

  constructor(page: Page) {
    super(page);
    this.inputSection = page.locator('div').filter({ hasText: /Input Polarization/i }).first();
    this.platesSection = page.locator('div').filter({ hasText: /Converter Plates/i }).first();
    this.calculateButton = page.getByRole('button', { name: /Calculate Spectra/i });
    this.addPlateButton = page.locator('button').filter({ has: page.locator('svg.lucide-plus') });
    this.removePlateButton = page.locator('button').filter({ has: page.locator('svg.lucide-minus') });
    this.plotPanel = page.locator('.recharts-wrapper').first();
  }

  async goto() {
    await this.navigate('/constructor');
  }

  async verifyPageLoaded() {
    await expect(this.page.locator('#root')).toBeAttached();
  }

  async addPlate() {
    if (await this.addPlateButton.isVisible()) {
      await this.addPlateButton.click();
      await this.page.waitForTimeout(200);
    }
  }

  async removePlate() {
    if (await this.removePlateButton.isVisible()) {
      await this.removePlateButton.click();
      await this.page.waitForTimeout(200);
    }
  }

  async calculate() {
    if (await this.calculateButton.isVisible()) {
      await this.calculateButton.click();
      await this.page.waitForTimeout(300);
    }
  }
}
