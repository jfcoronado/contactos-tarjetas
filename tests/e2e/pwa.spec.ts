import { expect, test } from '@playwright/test';

test('la página enlaza un manifest instalable con ícono para iOS', async ({ page, request }) => {
  await page.goto('/');

  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const respuesta = await request.get(href as string);
  expect(respuesta.ok()).toBe(true);
  const manifest = await respuesta.json();
  expect(manifest.name).toBe('Contactos desde Tarjetas');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.length).toBeGreaterThan(0);

  const icono = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await request.get(icono as string)).ok()).toBe(true);
});
