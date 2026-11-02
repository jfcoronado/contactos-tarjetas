import { expect, test, type Route } from '@playwright/test';
import { conClave, imagen, mensaje, responder, simularApi, TARJETA, VACIO } from './api-simulada';

test('inicio ofrece escanear y elegir de fotos, y avisa a dónde va la foto (H1.1, H1.4)', async ({ page }) => {
  await page.goto('/');
  const inicio = page.locator('#inicio');
  await expect(inicio.locator('label', { hasText: 'Escanear tarjeta' })).toBeVisible();
  await expect(inicio.locator('label', { hasText: 'Elegir de fotos' })).toBeVisible();
  await expect(page.locator('#camara')).toHaveAttribute('capture', 'environment');
  await expect(inicio).toContainText('Anthropic');
});

test('una foto se lee y sus datos se muestran; el texto de la tarjeta no se interpreta como HTML (H1.2, H2.1, H2.5)', async ({ page }) => {
  await conClave(page);
  let liberar = () => {};
  const espera = new Promise<void>((r) => (liberar = r));
  const peticiones = await simularApi(page, {
    actual: async (route) => {
      await espera;
      await responder(route, 200, mensaje(TARJETA));
    },
  });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));

  // Pantalla "Leyendo": se ve la foto y una barra indeterminada (H2.2).
  await expect(page.locator('#leyendo')).toBeVisible();
  await expect(page.locator('#foto-leyendo')).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('#progreso')).toBeVisible();
  expect(await page.locator('#progreso').getAttribute('value')).toBeNull();
  liberar();

  await expect(page.locator('#revisar')).toBeVisible();
  await expect(page.locator('#correos input').first()).toHaveValue('carlos.hernandez@constructoraaurora.mx');
  await expect(page.locator('#sitio-web')).toHaveValue('www.constructoraaurora.mx');
  await expect(page.locator('#telefonos input').first()).toHaveValue('+52 55 4321 8765');
  await expect(page.locator('#sin-asignar')).toContainText('<img src=x');
  await expect(page.locator('#sin-asignar img')).toHaveCount(0);
  expect(peticiones).toHaveLength(1);
});

test('una foto sin texto lo dice y deja repetir (H2.4)', async ({ page }) => {
  await conClave(page);
  await simularApi(page, { actual: (route) => responder(route, 200, mensaje(VACIO)) });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('sin-texto.jpg'));
  await expect(page.locator('#sin-texto')).toBeVisible();
  await expect(page.locator('#revisar label', { hasText: 'Repetir foto' })).toBeVisible();
  await expect(page.locator('#nombre')).toBeEditable();
});

test('la foto solo se envía a la API, como JPEG, y sin otros datos (RF-02, Constitución I)', async ({ page }) => {
  await conClave(page);
  const peticiones = await simularApi(page, { actual: (route) => responder(route, 200, mensaje(TARJETA)) });
  const externas: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && !['localhost', '127.0.0.1', 'api.anthropic.com'].includes(url.hostname)) externas.push(r.url());
  });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#revisar')).toBeVisible();

  expect(externas).toEqual([]);
  const contenido = peticiones[0]!.messages[0].content as { type: string; source?: { media_type: string; data: string } }[];
  expect(contenido.map((c) => c.type)).toEqual(['image', 'text']);
  expect(contenido[0]!.source!.media_type).toBe('image/jpeg');
  // Un JPEG en base64 siempre empieza por "/9j/".
  expect(contenido[0]!.source!.data.startsWith('/9j/')).toBe(true);
});

test('sin clave la pide y, al guardarla, sigue con la foto elegida (H7.1)', async ({ page }) => {
  const peticiones = await simularApi(page, { actual: (route) => responder(route, 200, mensaje(TARJETA)) });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));

  await expect(page.locator('#configuracion')).toBeVisible();
  await expect(page.locator('#aviso-falta-clave')).toBeVisible();
  expect(peticiones).toHaveLength(0);

  await page.locator('#clave').fill('clave-de-prueba');
  await page.getByRole('button', { name: 'Guardar clave' }).click();
  await expect(page.locator('#correos input').first()).toHaveValue('carlos.hernandez@constructoraaurora.mx');
  expect(peticiones).toHaveLength(1);
});

test('sin clave, volver a inicio no envía la foto', async ({ page }) => {
  const peticiones = await simularApi(page, { actual: (route) => responder(route, 200, mensaje(TARJETA)) });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.locator('#inicio')).toBeVisible();

  await page.getByRole('button', { name: 'Configuración' }).click();
  await expect(page.locator('#aviso-falta-clave')).toBeHidden();
  await page.locator('#clave').fill('clave-de-prueba');
  await page.getByRole('button', { name: 'Guardar clave' }).click();
  await expect(page.locator('#configuracion')).toBeVisible();
  expect(peticiones).toHaveLength(0);
});

test('si la clave es inválida lo dice, conserva la foto y deja corregirla y seguir (H2.6)', async ({ page }) => {
  await conClave(page);
  const respuesta = {
    actual: (route: Route) => responder(route, 401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }),
  };
  const peticiones = await simularApi(page, respuesta);
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));

  await expect(page.locator('#estado')).toContainText('no aceptó tu clave');
  await expect(page.locator('#estado')).not.toContainText('invalid x-api-key');
  await expect(page.locator('#foto-leyendo')).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('#progreso')).toBeHidden();

  respuesta.actual = (route) => responder(route, 200, mensaje(TARJETA));
  await page.getByRole('button', { name: 'Abrir Configuración' }).click();
  await page.locator('#clave').fill('clave-buena');
  await page.getByRole('button', { name: 'Guardar clave' }).click();
  await expect(page.locator('#correos input').first()).toHaveValue('carlos.hernandez@constructoraaurora.mx');
  expect(peticiones).toHaveLength(2);
});

test('si el servicio falla deja reintentar con la misma foto (H2.6)', async ({ page }) => {
  await conClave(page);
  const respuesta = {
    actual: (route: Route) => responder(route, 529, { type: 'error', error: { type: 'overloaded_error', message: 'overloaded' } }),
  };
  await simularApi(page, respuesta);
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));

  await expect(page.locator('#estado')).toContainText('ocupado');
  await expect(page.getByRole('button', { name: 'Abrir Configuración' })).toBeHidden();

  respuesta.actual = (route) => responder(route, 200, mensaje(TARJETA));
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('#correos input').first()).toHaveValue('carlos.hernandez@constructoraaurora.mx');
});

test('sin conexión lo dice y deja reintentar (H2.6)', async ({ page }) => {
  await conClave(page);
  await page.route('https://api.anthropic.com/**', (route) => route.abort('internetdisconnected'));
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#estado')).toContainText('No hay conexión');
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
});
