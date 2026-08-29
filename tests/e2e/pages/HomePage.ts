import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly heroTitle: Locator;
  readonly broadbandCard: Locator;
  readonly attenuatorCard: Locator;
  readonly constructorCard: Locator;

  constructor(page: Page) {
    super(page);
    this.heroTitle = page.locator('h1').first();
    this.broadbandCard = page.locator('.group').filter({ hasText: 'Broadband Studio' }).first();
    this.attenuatorCard = page.locator('.group').filter({ hasText: 'Attenuator Studio' }).first();
    this.constructorCard = page.locator('.group').filter({ hasText: 'Constructor' }).first();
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
}
