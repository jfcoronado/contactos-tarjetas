import { expect, test, type Page } from '@playwright/test';
import { conClave, imagen, mensaje, responder, simularApi, TARJETA, VACIO } from './api-simulada';

const CONTACTO = {
  ...TARJETA,
  nombre: 'María José',
  apellido: 'Peña',
  empresa: 'Grupo Acme, S.A.',
  sinAsignar: ['Lema'],
};

async function leer(page: Page, datos: unknown): Promise<void> {
  // Se guarda el último archivo creado para poder leer su contenido en la prueba.
  await page.addInitScript(() => {
    const original = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (objeto: Blob | MediaSource) => {
      if (objeto instanceof File && objeto.name.endsWith('.vcf')) (window as unknown as { vcf: File }).vcf = objeto;
      return original(objeto);
    };
  });
  await conClave(page);
  await simularApi(page, { actual: (route) => responder(route, 200, mensaje(datos)) });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#revisar')).toBeVisible();
}

/** El vCard con las líneas plegadas ya unidas. */
const vcard = (page: Page) =>
  page.evaluate(async () => {
    const texto = await (window as unknown as { vcf: File }).vcf.text();
    return texto.replace(/\r\n /g, '');
  });

async function guardar(page: Page): Promise<string> {
  const [descarga] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Guardar contacto' }).click()]);
  await expect(page.locator('#listo')).toBeVisible();
  // WebKit en Linux sugiere "Ana_Peña.vcf" para "Ana Peña.vcf"; el atributo exacto se revisa en el enlace.
  return descarga.suggestedFilename().replaceAll('_', ' ');
}

test('sin nombre ni empresa pide al menos uno y no crea nada (H3.4)', async ({ page }) => {
  await leer(page, VACIO);
  let descargas = 0;
  page.on('download', () => descargas++);

  await page.getByRole('button', { name: 'Guardar contacto' }).click();
  await expect(page.locator('#error-validacion')).toBeVisible();
  await expect(page.locator('#error-validacion')).toContainText('nombre o la empresa');
  await expect(page.locator('#revisar')).toBeVisible();
  await expect(page.locator('#nombre')).toBeFocused();

  await page.locator('#apellido').fill('Solo Apellido');
  await page.getByRole('button', { name: 'Guardar contacto' }).click();
  await expect(page.locator('#error-validacion')).toBeVisible();
  expect(descargas).toBe(0);

  await page.locator('#empresa').fill('Acme');
  expect(await guardar(page)).toBe('Solo Apellido.vcf');
  await page.getByRole('button', { name: 'Volver a editar' }).click();
  await expect(page.locator('#error-validacion')).toBeHidden();
});

test('el vCard lleva lo editado, la foto y las notas, con acentos y ñ (H4.1, H4.2, H4.4, H4.5)', async ({ page }) => {
  await leer(page, CONTACTO);
  await page.locator('#cargo').fill('Directora Comercial');
  await page.getByLabel('Dónde lo conocí (opcional)').fill('Expo Industrial');
  await page.locator('#notas').fill('Llamar el lunes');
  await page.getByRole('button', { name: 'Agregar correo' }).click();
  await page.locator('#correos input').nth(1).fill('segunda@acme.com');
  await page.getByRole('button', { name: 'Agregar teléfono' }).click(); // queda vacío: no debe aparecer

  expect(await guardar(page)).toBe('María José Peña.vcf');
  const vcf = await vcard(page);
  expect(vcf).toContain('N:Peña;María José;;;');
  expect(vcf).toContain('ORG:Grupo Acme\\, S.A.');
  expect(vcf).toContain('TITLE:Directora Comercial');
  expect(vcf).toContain('TEL;TYPE=CELL:+52 55 4321 8765');
  expect(vcf.match(/^TEL/gm)).toHaveLength(1);
  expect(vcf).toContain('EMAIL;TYPE=INTERNET:carlos.hernandez@constructoraaurora.mx');
  expect(vcf).toContain('EMAIL;TYPE=INTERNET:segunda@acme.com');
  expect(vcf).toContain('URL:https://www.constructoraaurora.mx');
  expect(vcf).toMatch(/NOTE:Escaneado el \d{2}\/\d{2}\/\d{4}\\nDónde lo conocí: Expo Industrial\\nLlamar el lunes/);
  expect(vcf).toMatch(/PHOTO;ENCODING=b;TYPE=JPEG:\/9j\//);
  expect(vcf).not.toContain('Lema'); // el texto sin asignar no se guarda
});

test('llenar a mano también lleva la foto en el contacto (RF-12)', async ({ page }) => {
  await page.addInitScript(() => {
    const original = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (objeto: Blob | MediaSource) => {
      if (objeto instanceof File && objeto.name.endsWith('.vcf')) (window as unknown as { vcf: File }).vcf = objeto;
      return original(objeto);
    };
  });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await page.locator('#configuracion').getByRole('button', { name: 'Llenar a mano' }).click();
  await page.locator('#nombre').fill('Ana');
  await guardar(page);
  expect(await vcard(page)).toMatch(/PHOTO;ENCODING=b;TYPE=JPEG:\/9j\//);
});

test('la pantalla final da un enlace real para abrirlo otra vez y deja volver a editar', async ({ page }) => {
  await leer(page, CONTACTO);
  await guardar(page);

  const enlace = page.getByRole('link', { name: 'Abrir contacto otra vez' });
  await expect(enlace).toHaveAttribute('download', 'María José Peña.vcf');
  await expect(enlace).toHaveAttribute('href', /^blob:/);

  await page.getByRole('button', { name: 'Volver a editar' }).click();
  await expect(page.locator('#revisar')).toBeVisible();
  await expect(page.locator('#nombre')).toHaveValue('María José');
  await page.locator('#nombre').fill('Ana');
  expect(await guardar(page)).toBe('Ana Peña.vcf');
  expect(await vcard(page)).toContain('N:Peña;Ana;;;');
});

test('"Terminar" borra la foto y los datos; solo queda la clave (H4.3, RF-09)', async ({ page }) => {
  await leer(page, CONTACTO);
  await page.getByLabel('Dónde lo conocí (opcional)').fill('Expo');
  await guardar(page);

  await page.getByRole('button', { name: 'Terminar' }).click();
  await expect(page.locator('#inicio')).toBeVisible();
  await expect(page.locator('#foto-revisar')).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('#foto-leyendo')).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('#abrir-contacto')).not.toHaveAttribute('href', /.+/);
  await expect(page.locator('#nombre')).toHaveValue('');
  await expect(page.locator('#donde-lo-conoci')).toHaveValue('');
  await expect(page.locator('#sin-asignar li')).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['contactos-clave-api']);
});

test('escanear otra desde la pantalla final empieza limpio con un toque (H4.3)', async ({ page }) => {
  await leer(page, CONTACTO);
  await page.getByLabel('Dónde lo conocí (opcional)').fill('Expo');
  await guardar(page);

  await expect(page.locator('#listo label', { hasText: 'Escanear otra' })).toBeVisible();
  await expect(page.locator('#siguiente')).toHaveAttribute('capture', 'environment');
  await page.locator('#siguiente-galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#revisar')).toBeVisible();
  await expect(page.getByLabel('Dónde lo conocí (opcional)')).toHaveValue('');
  await expect(page.locator('#nombre')).toHaveValue('María José');
});
