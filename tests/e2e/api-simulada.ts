import type { Page, Route } from '@playwright/test';

// La API de Claude se simula: las pruebas no necesitan clave ni gastan saldo.

// Rutas relativas a la raíz del proyecto (donde corre Playwright).
export const imagen = (nombre: string) => `tests/fixtures/imagenes/${nombre}`;

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

export const VACIO = { nombre: '', apellido: '', empresa: '', cargo: '', telefonos: [], correos: [], sitioWeb: '', direccion: '', sinAsignar: [] };
export const TARJETA = {
  ...VACIO,
  nombre: 'Carlos',
  apellido: 'Hernández',
  telefonos: [{ tipo: 'movil', numero: '+52 55 4321 8765' }],
  correos: ['carlos.hernandez@constructoraaurora.mx'],
  sitioWeb: 'www.constructoraaurora.mx',
  sinAsignar: ['<img src=x onerror="document.title=1">'],
};

export const responder = (route: Route, status: number, cuerpo: unknown) =>
  route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json', 'x-should-retry': 'false' }, body: JSON.stringify(cuerpo) });

export const mensaje = (datos: unknown) => ({
  id: 'msg',
  type: 'message',
  role: 'assistant',
  model: 'claude-haiku-5-5',
  stop_reason: 'end_turn',
  content: [{ type: 'text', text: JSON.stringify(datos) }],
  usage: { input_tokens: 3000, output_tokens: 500 },
});

/** Simula la API; `respuesta` puede cambiar durante la prueba. Devuelve las peticiones recibidas. */
export async function simularApi(page: Page, respuesta: { actual: (route: Route) => Promise<void> }) {
  const peticiones: Record<string, any>[] = [];
  await page.route('https://api.anthropic.com/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    peticiones.push(route.request().postDataJSON() as Record<string, any>);
    return respuesta.actual(route);
  });
  return peticiones;
}

export const conClave = (page: Page) => page.addInitScript(() => localStorage.setItem('contactos-clave-api', 'clave-de-prueba'));
