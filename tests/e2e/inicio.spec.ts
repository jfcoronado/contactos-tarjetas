import { expect, test } from '@playwright/test';

test('la página de inicio muestra el título', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Contactos desde Tarjetas' })).toBeVisible();
});
