import { test, expect } from '@playwright/test';
import { BroadbandPage } from './pages/BroadbandPage';

test.describe('Network & API Communication', () => {
  test('track calculate communication between UI and backend API', async ({ page }) => {
    let requestSent = false;
    let responseReceived = false;

    page.on('request', (request) => {
      if (request.url().includes('/api/calculate')) {
        requestSent = true;
      }
    });

    page.on('response', (response) => {
      if (response.url().includes('/api/calculate')) {
        responseReceived = true;
      }
    });

    const broadbandPage = new BroadbandPage(page);
    await broadbandPage.goto();
    await broadbandPage.verifyPageLoaded();

    // Trigger recalculate check
    const checkBtn = page.getByRole('button', { name: /Check Angles|Manual|Проверить углы|btn_recalculate/i });
    if (await checkBtn.isVisible()) {
      await checkBtn.click();
      await page.waitForResponse((res) => res.url().includes('/api/calculate'), { timeout: 30000 }).catch(() => {});
    }

    expect(requestSent || responseReceived).toBeTruthy();
  });
});

