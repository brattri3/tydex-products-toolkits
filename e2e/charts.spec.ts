import { test, expect } from '@playwright/test';

test.describe('Graphical Elements Validation (Charts)', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    
    // Надежно закрываем окно приветствия перед каждым тестом
    // Используем try-catch и явное ожидание, так как isVisible может срабатывать слишком рано
    const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
    try {
      await getStartedBtn.click({ timeout: 5000 });
    } catch (e) {
      console.log('Welcome screen not shown or already closed.');
    }
  });

  test('should render bootstrap shadows (Area) on charts when enabled', async ({ page }) => {
    // 1. Мокирование ответа сервера, чтобы жестко задать данные с bootstrap
    // Это лучший способ тестировать UI графики: мы точно знаем, что данные есть.
    await page.route('/api/calculate', async route => {
      const json = {
        angles: [0, 45, 90],
        metrics: { rms_ell: 0, rms_az: 0, avg_az_err_deg: 0, avg_purity: 1 },
        plots: {
          wavelengths: [100, 150, 200],
          ellipticity: [0, 0, 0],
          azimuth: [45, 45, 45],
        },
        // Подделываем ОЧЕНЬ широкие тени, чтобы их точно было видно
        uncertainty: {
          ellipticity: { min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] },
          azimuth: { min: [30, 30, 30], max: [60, 60, 60] },
          retardation: { min: [80, 80, 80], max: [100, 100, 100] },
          eoa: { min: [0, 0, 0], max: [10, 10, 10] }
        }
      };
      await route.fulfill({ json });
    });

    // Запускаем расчет (Manual Check)
    await page.getByRole('button', { name: /Manual Check/i }).click();

    // Ожидаем рендеринга области Canvas/Recharts
    const chartAreaContainer = page.locator('.recharts-wrapper').first();
    await expect(chartAreaContainer).toBeVisible();

    // В Recharts компонент <Area dataKey="ell_range"> создает SVG элемент с классом recharts-area
    // Проверям наличие элементов "теней", созданных тегом <Area>
    const areaShapes = page.locator('.recharts-area-area');
    
    // Как минимум 2 графика (ellipticity, azimuth) должны иметь тени
    await expect(areaShapes).toHaveCount(2);

    // Можно также проверить, что границы теней (пунктирные линии) отрендерены
    // Recharts добавляет name="ell_min" для этих линий
    const minLine = page.locator('.recharts-line .recharts-line-curve').nth(0);
    await expect(minLine).toBeVisible();
    
    // ВИЗУАЛЬНОЕ ТЕСТИРОВАНИЕ: Сравнение пикселей
    // Убедитесь, что настроили таймауты и стабильные начальные условия.
    // await expect(page.locator('.bg-dusty-800').first()).toHaveScreenshot('chart-with-shadows.png');
  });

});
