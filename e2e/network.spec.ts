import { test } from '@playwright/test';

test('track bootstrap communication between UI and Core', async ({ page }) => {
  // Расширенное логирование сети
  page.on('request', request => {
    if (request.url().includes('/api/calculate')) {
      console.log('>> SENT TO CORE:', request.postData());
    }
  });

  page.on('response', async response => {
    if (response.url().includes('/api/calculate')) {
      const status = response.status();
      const url = response.url();
      try {
        const text = await response.text();
        try {
          const body = JSON.parse(text);
          console.log(`<< RECEIVED FROM CORE (Status ${status}):`, JSON.stringify(body, null, 2).substring(0, 400) + '...');
          
          if (body.uncertainty) {
            console.log('SUCCESS: Core returned uncertainty data (bootstrap)!');
          } else {
            console.warn('WARNING: Core result does NOT contain uncertainty data. "with_bootstrap" was likely false.');
          }
        } catch (jsonErr) {
          console.error(`<< ERROR: Status ${status} but NOT A JSON. Raw body snippet: "${text.substring(0, 200)}..."`);
        }
      } catch (e: any) {
        console.error(`<< CRITICAL ERROR reading response from ${url}:`, e.message);
      }
    }
  });

  await page.goto('/');

  // 1. Проходим приветствие
  const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
  try {
    await getStartedBtn.click({ timeout: 5000 });
  } catch {
    console.log('Welcome screen not shown or already closed.');
  }

  // 2. ЯВНО ВКЛЮЧАЕМ BOOTSTRAP В НАСТРОЙКАХ
  console.log('--- Opening Settings to enable Bootstrap ---');
  await page.getByRole('button', { name: /Settings|Настройки/i }).click();

  console.log('Scrolling to Bootstrap checkbox...');
  // Локатор для вашего конкретного span
  const bootstrapSpan = page.locator('span').getByText('Calculate Bootstrap instantly');

  // ИСПРАВЛЕНИЕ: Принудительно прокручиваем меню до этого элемента
  await bootstrapSpan.scrollIntoViewIfNeeded();

  console.log('Toggling Bootstrap ON...');
  // Кликаем по нему, когда он гарантированно в зоне видимости
  await bootstrapSpan.click();

  console.log('Clicking Apply & Save...');
  await page.getByRole('button', { name: /Apply & Save/i }).click();
  console.log('Settings applied.');

  // 3. ЗАПУСКАЕМ MAGIC SEARCH
  const magicBtn = page.getByRole('button', { name: /Magic|Найти решение/i });
  console.log('--- Triggering Magic Search (Should have bootstrap now) ---');
  await magicBtn.click();

  // Ждем ответа (Bootstrap может считаться долго, до 30-60 сек в зависимости от итераций)
  await page.waitForResponse(response => response.url().includes('/api/calculate'), { timeout: 60000 });

  // 4. ТЕСТИРУЕМ MANUAL CHECK
  const manualBtn = page.getByRole('button', { name: /Manual|Проверить углы/i });
  console.log('--- Triggering Manual Check ---');
  await manualBtn.click();
  await page.waitForResponse(response => response.url().includes('/api/calculate'), { timeout: 20000 });
});
