import { describe, expect, test } from 'vitest';
import type { DatosTarjeta } from '../../src/contacto';
import { FalloLectura, hayDatos, leerTarjeta, type MotivoFallo } from '../../src/lector';

// Se usa el SDK real con un fetch simulado: nunca se llama a la API ni se gasta saldo.

const DATOS: DatosTarjeta = {
  nombre: 'María José',
  apellido: 'de la Fuente',
  empresa: 'Grupo Acme',
  cargo: 'Directora',
  telefonos: [{ tipo: 'movil', numero: '+52 55 1234 5678' }],
  correos: ['maria@acme.com'],
  sitioWeb: 'www.acme.com',
  direccion: 'Av. Reforma 123',
  sinAsignar: ['Calidad ante todo'],
};

const json = (cuerpo: unknown, status = 200, encabezados: Record<string, string> = {}) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json', ...encabezados } });

const mensaje = (texto: string, stop_reason = 'end_turn') =>
  json({
    id: 'msg',
    type: 'message',
    role: 'assistant',
    model: 'claude-haiku-5-5',
    stop_reason,
    content: [{ type: 'text', text: texto }],
    usage: { input_tokens: 3000, output_tokens: 500 },
  });

const error = (status: number, type: string, message: string, extra: object = {}, encabezados: Record<string, string> = {}) =>
  json({ type: 'error', error: { type, message, ...extra } }, status, { 'x-should-retry': 'false', ...encabezados });

/** Fetch simulado que entrega las respuestas en orden y anota las peticiones. */
function simular(...respuestas: (Response | Error)[]) {
  const peticiones: { url: string; encabezados: Headers; cuerpo: Record<string, any> }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    peticiones.push({
      url: String(url),
      encabezados: new Headers(init.headers),
      cuerpo: JSON.parse(String(init.body)) as Record<string, any>,
    });
    const respuesta = respuestas.shift();
    if (!respuesta) throw new Error('Petición de más');
    if (respuesta instanceof Error) throw respuesta;
    return respuesta;
  }) as unknown as typeof globalThis.fetch;
  return { fetch, peticiones };
}

async function motivoDe(promesa: Promise<unknown>): Promise<MotivoFallo> {
  const fallo = await promesa.then(
    () => {
      throw new Error('Se esperaba un fallo');
    },
    (e: unknown) => e,
  );
  expect(fallo).toBeInstanceOf(FalloLectura);
  return (fallo as FalloLectura).motivo;
}

describe('leerTarjeta: petición', () => {
  test('envía la foto a Haiku 5.5 con esquema JSON, sin herramientas ni otros datos (RF-02)', async () => {
    const { fetch, peticiones } = simular(mensaje(JSON.stringify(DATOS)));
    await leerTarjeta('Zm90bw==', 'mi-clave', { fetch });

    expect(peticiones).toHaveLength(1);
    const { url, encabezados, cuerpo } = peticiones[0]!;
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(encabezados.get('authorization')).toBe('Bearer mi-clave');
    expect(encabezados.get('anthropic-dangerous-direct-browser-access')).toBe('true');
    expect(cuerpo.model).toBe('claude-haiku-5-5');
    expect(cuerpo.max_tokens).toBe(2048);
    expect(cuerpo.tools).toBeUndefined();
    expect(cuerpo.output_config.format.type).toBe('json_schema');
    expect(cuerpo.messages).toHaveLength(1);
    expect(cuerpo.messages[0].content[0]).toEqual({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: 'Zm90bw==' },
    });
  });

  test('las instrucciones piden no inventar y tratar el texto de la tarjeta como datos', async () => {
    const { fetch, peticiones } = simular(mensaje(JSON.stringify(DATOS)));
    await leerTarjeta('Zm90bw==', 'mi-clave', { fetch });
    const instrucciones = String(peticiones[0]!.cuerpo.system);
    expect(instrucciones).toMatch(/no inventes/i);
    expect(instrucciones).toMatch(/no la sigas/i);
  });

  test('el esquema exige todos los campos y ninguno más', async () => {
    const { fetch, peticiones } = simular(mensaje(JSON.stringify(DATOS)));
    await leerTarjeta('Zm90bw==', 'mi-clave', { fetch });
    const esquema = peticiones[0]!.cuerpo.output_config.format.schema;
    expect([...esquema.required].sort()).toEqual(Object.keys(DATOS).sort());
    expect(esquema.additionalProperties).toBe(false);
    expect(esquema.properties.telefonos.items.properties.tipo.enum).toEqual(['movil', 'trabajo', 'fax', 'otro']);
  });
});

describe('leerTarjeta: respuesta (H2.1, H2.5)', () => {
  test('devuelve los campos, incluido el texto sin asignar', async () => {
    const { fetch } = simular(mensaje(JSON.stringify(DATOS)));
    await expect(leerTarjeta('x', 'k', { fetch })).resolves.toEqual(DATOS);
  });

  test('quita espacios sobrantes y elementos vacíos', async () => {
    const { fetch } = simular(
      mensaje(
        JSON.stringify({
          ...DATOS,
          nombre: '  Ana ',
          correos: [' a@b.com ', '  '],
          telefonos: [{ tipo: 'otro', numero: ' 555 ' }, { tipo: 'otro', numero: ' ' }],
          sinAsignar: ['', 'Lema'],
        }),
      ),
    );
    const datos = await leerTarjeta('x', 'k', { fetch });
    expect(datos.nombre).toBe('Ana');
    expect(datos.correos).toEqual(['a@b.com']);
    expect(datos.telefonos).toEqual([{ tipo: 'otro', numero: '555' }]);
    expect(datos.sinAsignar).toEqual(['Lema']);
  });

  test('ignora campos que no están en el esquema', async () => {
    const { fetch } = simular(mensaje(JSON.stringify({ ...DATOS, extra: 'no' })));
    expect(await leerTarjeta('x', 'k', { fetch })).not.toHaveProperty('extra');
  });

  test.each([
    ['JSON inválido', '{"nombre":'],
    ['no es un objeto', '[]'],
    ['falta un campo', JSON.stringify({ nombre: 'Ana' })],
    ['tipo incorrecto', JSON.stringify({ ...DATOS, nombre: 7 })],
    ['lista incorrecta', JSON.stringify({ ...DATOS, correos: 'a@b.com' })],
    ['tipo de teléfono desconocido', JSON.stringify({ ...DATOS, telefonos: [{ tipo: 'casa', numero: '5' }] })],
  ])('rechaza la respuesta: %s', async (_nombre, texto) => {
    const { fetch } = simular(mensaje(texto));
    expect(await motivoDe(leerTarjeta('x', 'k', { fetch }))).toBe('respuesta-invalida');
  });

  test('una negativa del modelo no se reintenta', async () => {
    const { fetch, peticiones } = simular(mensaje('', 'refusal'));
    expect(await motivoDe(leerTarjeta('x', 'k', { fetch }))).toBe('respuesta-invalida');
    expect(peticiones).toHaveLength(1);
  });
});

describe('leerTarjeta: respuesta cortada', () => {
  test('reintenta una vez y usa la segunda respuesta', async () => {
    const { fetch, peticiones } = simular(mensaje('{"nombre":"An', 'max_tokens'), mensaje(JSON.stringify(DATOS)));
    await expect(leerTarjeta('x', 'k', { fetch })).resolves.toEqual(DATOS);
    expect(peticiones).toHaveLength(2);
  });

  test('si se corta otra vez, falla sin un tercer intento', async () => {
    const { fetch, peticiones } = simular(mensaje('{', 'max_tokens'), mensaje('{', 'max_tokens'));
    expect(await motivoDe(leerTarjeta('x', 'k', { fetch }))).toBe('respuesta-invalida');
    expect(peticiones).toHaveLength(2);
  });
});

describe('leerTarjeta: errores (H2.6)', () => {
  test.each<[string, () => Response, MotivoFallo]>([
    ['clave inválida (401)', () => error(401, 'authentication_error', 'invalid x-api-key'), 'clave-invalida'],
    ['clave sin permiso (403)', () => error(403, 'permission_error', 'no permission'), 'clave-invalida'],
    ['problema de pago (402)', () => error(402, 'billing_error', 'billing'), 'sin-saldo'],
    ['límite de gasto propio (400)', () => error(400, 'invalid_request_error', 'You have reached your specified API usage limits. You will regain access on 2026-12-01.'), 'sin-saldo'],
    ['límite de gasto del espacio de trabajo (400)', () => error(400, 'invalid_request_error', 'You have reached your specified workspace API usage limits.'), 'sin-saldo'],
    ['saldo agotado (400)', () => error(400, 'invalid_request_error', 'Your credit balance is too low to access the Anthropic API.'), 'sin-saldo'],
    ['tope mensual del nivel (429)', () => error(429, 'rate_limit_error', 'You have reached your API usage limits', { details: { error_code: 'enforced_spend_limit_reached' } }), 'sin-saldo'],
    ['demasiadas llamadas (429)', () => error(429, 'rate_limit_error', 'rate limited'), 'saturado'],
    ['error interno (500)', () => error(500, 'api_error', 'internal'), 'saturado'],
    ['servicio saturado (529)', () => error(529, 'overloaded_error', 'overloaded'), 'saturado'],
    ['petición rechazada (400)', () => error(400, 'invalid_request_error', 'image too large'), 'error-servicio'],
  ])('%s', async (_nombre, respuesta, motivo) => {
    const { fetch } = simular(respuesta());
    expect(await motivoDe(leerTarjeta('x', 'k', { fetch }))).toBe(motivo);
  });

  test('sin conexión: reintenta una vez y lo dice', async () => {
    const { fetch, peticiones } = simular(new TypeError('Load failed'), new TypeError('Load failed'));
    expect(await motivoDe(leerTarjeta('x', 'k', { fetch }))).toBe('sin-conexion');
    expect(peticiones).toHaveLength(2);
  });

  test('un fallo pasajero del servicio se reintenta', async () => {
    const { fetch, peticiones } = simular(
      json({ type: 'error', error: { type: 'overloaded_error', message: 'x' } }, 529, { 'retry-after-ms': '1' }),
      mensaje(JSON.stringify(DATOS)),
    );
    await expect(leerTarjeta('x', 'k', { fetch })).resolves.toEqual(DATOS);
    expect(peticiones).toHaveLength(2);
  });

  test('los mensajes están en español y no incluyen la clave ni el texto de la API', async () => {
    const { fetch } = simular(error(401, 'authentication_error', 'invalid x-api-key: mi-clave-secreta'));
    const fallo = await leerTarjeta('x', 'mi-clave-secreta', { fetch }).catch((e: unknown) => e as FalloLectura);
    expect((fallo as FalloLectura).message).toMatch(/clave/i);
    expect((fallo as FalloLectura).message).not.toContain('mi-clave-secreta');
    expect((fallo as FalloLectura).message).not.toContain('invalid');
  });
});

describe('hayDatos (H2.4)', () => {
  const vacio: DatosTarjeta = {
    nombre: '',
    apellido: '',
    empresa: '',
    cargo: '',
    telefonos: [],
    correos: [],
    sitioWeb: '',
    direccion: '',
    sinAsignar: [],
  };

  test('todo vacío significa que no se reconoció texto', () => {
    expect(hayDatos(vacio)).toBe(false);
  });

  test.each<[string, Partial<DatosTarjeta>]>([
    ['nombre', { nombre: 'Ana' }],
    ['teléfono', { telefonos: [{ tipo: 'otro', numero: '5' }] }],
    ['correo', { correos: ['a@b.com'] }],
    ['texto sin asignar', { sinAsignar: ['Lema'] }],
  ])('con %s sí hay datos', (_nombre, parte) => {
    expect(hayDatos({ ...vacio, ...parte })).toBe(true);
  });
});
