import { expect, test } from '@playwright/test';

// Rutas relativas a la raíz del proyecto (donde corre Playwright).
const imagen = (nombre: string) => `tests/fixtures/imagenes/${nombre}`;

// El OCR corre de verdad (Tesseract en WebKit), por eso estas pruebas tardan más.
test.describe.configure({ timeout: 180_000 });

test('inicio ofrece escanear y elegir de fotos (H1.1, H1.4)', async ({ page }) => {
  await page.goto('/');
  const inicio = page.locator('#inicio');
  await expect(inicio.locator('label', { hasText: 'Escanear tarjeta' })).toBeVisible();
  await expect(inicio.locator('label', { hasText: 'Elegir de fotos' })).toBeVisible();
  await expect(page.locator('#camara')).toHaveAttribute('capture', 'environment');
});

test('una foto de tarjeta se lee y se separa en campos (H1.2, H2.1)', async ({ page }) => {
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));

  // Pantalla "Leyendo": se ve la foto y el progreso.
  await expect(page.locator('#leyendo')).toBeVisible();
  await expect(page.locator('#foto-leyendo')).toHaveAttribute('src', /^blob:/);

  const campos = page.locator('#campos');
  await expect(campos).toBeVisible({ timeout: 150_000 });
  await expect(campos).toContainText('carlos.hernandez@constructoraaurora.mx');
  await expect(campos).toContainText('www.constructoraaurora.mx');
  await expect(campos).toContainText('+52 55 4321 8765');
});

test('una foto sin texto lo dice y deja repetir (H2.4)', async ({ page }) => {
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('sin-texto.jpg'));
  await expect(page.locator('#sin-texto')).toBeVisible({ timeout: 150_000 });
  await expect(page.locator('#resultado label', { hasText: 'Escanear otra' })).toBeVisible();
});

test('los archivos del OCR se sirven desde la propia app, no desde un CDN (Constitución I)', async ({ page }) => {
  const externas: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && !url.protocol.startsWith('blob') && !url.protocol.startsWith('data')) {
      externas.push(r.url());
    }
  });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#campos')).toBeVisible({ timeout: 150_000 });
  expect(externas).toEqual([]);
});
