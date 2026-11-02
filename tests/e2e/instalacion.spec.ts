import { expect, test } from '@playwright/test';

test.use({
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',
});

test('en Safari sin instalar explica cómo instalarla; al cerrarla no vuelve (H5.3)', async ({ page }) => {
  await page.goto('/');
  const ayuda = page.locator('#ayuda-instalar');
  await expect(ayuda).toBeVisible();
  await expect(ayuda).toContainText('Compartir');
  await expect(ayuda).toContainText('Agregar a pantalla de inicio');

  await ayuda.getByRole('button', { name: 'Entendido' }).click();
  await expect(ayuda).toBeHidden();

  await page.reload();
  await expect(page.locator('#inicio')).toBeVisible();
  await expect(ayuda).toBeHidden();
});

test('no aparece dentro de la app instalada', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await page.goto('/');
  await expect(page.locator('#inicio')).toBeVisible();
  await expect(page.locator('#ayuda-instalar')).toBeHidden();
});
