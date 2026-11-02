import { expect, test, type Page, type Route } from '@playwright/test';
import { conClave, imagen, mensaje, responder, simularApi, TARJETA, VACIO } from './api-simulada';

async function leer(page: Page, datos: unknown): Promise<void> {
  await conClave(page);
  await simularApi(page, { actual: (route) => responder(route, 200, mensaje(datos)) });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#revisar')).toBeVisible();
}

const DOS_TELEFONOS = {
  ...TARJETA,
  empresa: 'Constructora Aurora',
  cargo: 'Director',
  direccion: 'Av. Reforma 123',
  telefonos: [
    { tipo: 'trabajo', numero: '+52 55 1111 2222' },
    { tipo: 'fax', numero: '+52 55 3333 4444' },
  ],
  correos: ['uno@aurora.mx', 'dos@aurora.mx'],
};

test('muestra la foto y todos los datos leídos en campos editables (H3.1, H3.3)', async ({ page }) => {
  await leer(page, DOS_TELEFONOS);

  await expect(page.locator('#foto-revisar')).toBeVisible();
  await expect(page.locator('#foto-revisar')).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('#sin-texto')).toBeHidden();
  await expect(page.locator('#nombre')).toHaveValue('Carlos');
  await expect(page.locator('#apellido')).toHaveValue('Hernández');
  await expect(page.locator('#empresa')).toHaveValue('Constructora Aurora');
  await expect(page.locator('#cargo')).toHaveValue('Director');
  await expect(page.locator('#direccion')).toHaveValue('Av. Reforma 123');
  await expect(page.locator('#telefonos select').nth(0)).toHaveValue('trabajo');
  await expect(page.locator('#telefonos input').nth(1)).toHaveValue('+52 55 3333 4444');
  await expect(page.locator('#telefonos select').nth(1)).toHaveValue('fax');
  await expect(page.locator('#correos input').nth(1)).toHaveValue('dos@aurora.mx');

  await page.locator('#cargo').fill('Gerente');
  await expect(page.locator('#cargo')).toHaveValue('Gerente');
  await page.locator('#empresa').fill('');
  await expect(page.locator('#empresa')).toHaveValue('');
});

test('se pueden borrar y agregar teléfonos y correos (H3.1, H3.2)', async ({ page }) => {
  await leer(page, DOS_TELEFONOS);

  await page.getByRole('button', { name: 'Borrar teléfono' }).first().click();
  await expect(page.locator('#telefonos input')).toHaveCount(1);
  await expect(page.locator('#telefonos input').first()).toHaveValue('+52 55 3333 4444');

  await page.getByRole('button', { name: 'Agregar teléfono' }).click();
  await expect(page.locator('#telefonos input')).toHaveCount(2);
  await page.locator('#telefonos input').nth(1).fill('555 0100');
  await page.locator('#telefonos select').nth(1).selectOption('otro');

  await page.getByRole('button', { name: 'Borrar correo' }).nth(1).click();
  await expect(page.locator('#correos input')).toHaveCount(1);
  await page.getByRole('button', { name: 'Agregar correo' }).click();
  await expect(page.locator('#correos input')).toHaveCount(2);
});

test('muestra el texto sin asignar aparte y como texto, no como HTML (H2.5)', async ({ page }) => {
  await leer(page, TARJETA);
  await expect(page.locator('#seccion-sin-asignar')).toBeVisible();
  await expect(page.locator('#sin-asignar')).toContainText('<img src=x');
  await expect(page.locator('#sin-asignar img')).toHaveCount(0);
});

test('sin texto sin asignar, esa sección no aparece', async ({ page }) => {
  await leer(page, { ...TARJETA, sinAsignar: [] });
  await expect(page.locator('#seccion-sin-asignar')).toBeHidden();
});

test('"Dónde lo conocí" es opcional y empieza vacío (H3.5)', async ({ page }) => {
  await leer(page, TARJETA);
  await expect(page.getByLabel('Dónde lo conocí (opcional)')).toHaveValue('');
  await expect(page.getByLabel('Dónde lo conocí (opcional)')).toBeEditable();
});

test('si no hay texto lo dice y deja el formulario vacío para llenar a mano (H2.4)', async ({ page }) => {
  await leer(page, VACIO);
  await expect(page.locator('#sin-texto')).toBeVisible();
  await expect(page.locator('#nombre')).toHaveValue('');
  await expect(page.locator('#telefonos input')).toHaveCount(1);
  await expect(page.locator('#correos input')).toHaveCount(1);
  await expect(page.locator('#seccion-sin-asignar')).toBeHidden();
});

test('una tarjeta nueva no conserva nada de la anterior', async ({ page }) => {
  await leer(page, DOS_TELEFONOS);
  await page.getByLabel('Dónde lo conocí (opcional)').fill('Expo');
  await page.locator('#notas').fill('Llamar el lunes');
  await page.getByRole('button', { name: 'Agregar correo' }).click();

  await page.locator('#otra-galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#telefonos input')).toHaveCount(2);
  await expect(page.locator('#correos input')).toHaveCount(2);
  await expect(page.getByLabel('Dónde lo conocí (opcional)')).toHaveValue('');
  await expect(page.locator('#notas')).toHaveValue('');
});

test('si la lectura falla deja llenar a mano con la misma foto (H2.6)', async ({ page }) => {
  await conClave(page);
  const peticiones = await simularApi(page, {
    actual: (route: Route) => responder(route, 529, { type: 'error', error: { type: 'overloaded_error', message: 'x' } }),
  });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#estado')).toContainText('ocupado');
  const antes = peticiones.length;

  await page.getByRole('button', { name: 'Llenar a mano' }).click();
  await expect(page.locator('#revisar')).toBeVisible();
  await expect(page.locator('#foto-revisar')).toBeVisible();
  await expect(page.locator('#foto-revisar')).toHaveAttribute('src', /^blob:/);
  await expect(page.locator('#sin-texto')).toBeHidden();
  await expect(page.locator('#nombre')).toHaveValue('');
  expect(peticiones).toHaveLength(antes); // llenar a mano no vuelve a enviar la foto
});

test('sin clave deja llenar a mano sin enviar la foto (H7.1)', async ({ page }) => {
  const peticiones = await simularApi(page, { actual: (route) => responder(route, 200, mensaje(TARJETA)) });
  await page.goto('/');
  await page.locator('#galeria').setInputFiles(imagen('tarjeta-ejemplo.jpg'));
  await expect(page.locator('#configuracion')).toBeVisible();

  await page.locator('#configuracion').getByRole('button', { name: 'Llenar a mano' }).click();
  await expect(page.locator('#revisar')).toBeVisible();
  await expect(page.locator('#foto-revisar')).toHaveAttribute('src', /^blob:/);
  expect(peticiones).toHaveLength(0);
});

test('abrir Configuración desde Inicio no ofrece llenar a mano', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Configuración' }).click();
  await expect(page.locator('#configuracion').getByRole('button', { name: 'Llenar a mano' })).toBeHidden();
});
