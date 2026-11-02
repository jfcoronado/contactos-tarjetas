import { expect, test } from '@playwright/test';

test('avisa qué se envía y a quién, y explica cómo conseguir la clave (H7.2, RF-15)', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#configuracion')).toBeHidden();
  await page.getByRole('button', { name: 'Configuración' }).click();

  const pantalla = page.locator('#configuracion');
  await expect(pantalla).toBeVisible();
  await expect(page.locator('#inicio')).toBeHidden();
  await expect(pantalla).toContainText('su foto se envía');
  await expect(pantalla).toContainText('Anthropic');
  await expect(pantalla.getByRole('link', { name: 'Consola de Anthropic' })).toBeVisible();

  await pantalla.getByRole('button', { name: 'Volver' }).click();
  await expect(page.locator('#inicio')).toBeVisible();
});

test('la clave se guarda, sigue tras recargar, nunca se muestra y se puede borrar (H7.3, H7.4, RF-14)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Configuración' }).click();
  const estado = page.locator('#estado-clave');
  const borrar = page.getByRole('button', { name: 'Borrar clave' });
  await expect(estado).toHaveText('Todavía no hay una clave guardada.');
  await expect(borrar).toBeHidden();

  await page.getByRole('button', { name: 'Guardar clave' }).click();
  await expect(estado).toHaveText('Pega tu clave antes de guardar.');

  await page.locator('#clave').fill('  clave-de-prueba\n');
  await page.getByRole('button', { name: 'Guardar clave' }).click();
  await expect(estado).toHaveText('Clave guardada en este teléfono.');
  await expect(page.locator('#clave')).toHaveValue('');

  await page.reload();
  await page.getByRole('button', { name: 'Configuración' }).click();
  await expect(estado).toHaveText('Ya hay una clave guardada en este teléfono.');
  await expect(page.locator('#clave')).toHaveValue('');
  await expect(page.locator('body')).not.toContainText('clave-de-prueba');
  expect(await page.evaluate(() => localStorage.getItem('contactos-clave-api'))).toBe('clave-de-prueba');

  await borrar.click();
  await expect(estado).toHaveText('Clave borrada de este teléfono.');
  await expect(borrar).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('contactos-clave-api'))).toBeNull();
});
