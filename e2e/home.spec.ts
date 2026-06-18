import { test, expect } from '@playwright/test';

test('has title and main UI components', async ({ page }) => {
  await page.goto('/');

  // Check the document title
  await expect(page).toHaveTitle(/Polarization Toolkit|TYDEX/i);

  // The application starts with a Welcome Modal.
  // We check for the branded text which is hardcoded in WelcomeModal.tsx
  await expect(page.getByText('TYDEX').first()).toBeVisible();
  
  // If the "Get Started" button is visible (it might be translating, so we check for key or text)
  const getStartedBtn = page.getByRole('button', { name: /Get Started|btn_get_started/i });
  if (await getStartedBtn.isVisible()) {
    await getStartedBtn.click();
  }

  // Now verify that the main application header is visible
  // Brand and name are in separate elements, so we check them individually
  await expect(page.getByText('TYDEX').first()).toBeVisible();
  await expect(page.getByText('Polarization Toolkit').first()).toBeVisible();
  
  // Basic check for the presence of the main input panel content
  // Using getByRole for precision (avoids picking up hidden translate-only elements)
  await expect(
    page.getByRole('heading', { name: /Input State|Входное состояние|lbl_input_state/i, level: 3 })
  ).toBeVisible();
});
