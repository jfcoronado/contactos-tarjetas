import { describe, expect, test } from 'vitest';
import type { LineaOcr } from '../../src/contacto';
import { separar } from '../../src/separador';
import { tarjetas } from '../fixtures/tarjetas';

/** Líneas de texto con altura normal (22), para pruebas pequeñas. */
const L = (...textos: string[]): LineaOcr[] => textos.map((texto) => ({ texto, altura: 22 }));
const soloDigitos = (s: string) => s.replace(/\D/g, '');

describe('correo (regla 1)', () => {
  test('lo encuentra en una línea sola', () => {
    expect(separar(L('maria@empresa.com')).correos).toEqual(['maria@empresa.com']);
  });

  test('lo encuentra con una etiqueta delante y puntuación detrás', () => {
    expect(separar(L('E-mail: ana.ruiz@empresa.com.mx.')).correos).toEqual(['ana.ruiz@empresa.com.mx']);
  });

  test('encuentra varios correos y conserva las mayúsculas escritas', () => {
    expect(separar(L('ventas@x.com', 'Jose.Perez@X.com')).correos).toEqual(['ventas@x.com', 'Jose.Perez@X.com']);
  });

  test('el dominio de un correo no se confunde con un sitio web', () => {
    const r = separar(L('maria@empresa.com'));
    expect(r.sitioWeb).toBe('');
    expect(r.sinAsignar).toEqual([]);
  });
});

describe('sitio web (regla 2)', () => {
  test.each([
    ['www.ejemplo.com', 'www.ejemplo.com'],
    ['Web: www.ejemplo.com.mx', 'www.ejemplo.com.mx'],
    ['http://www.ejemplo.com', 'http://www.ejemplo.com'],
    ['https://ejemplo.com/contacto', 'https://ejemplo.com/contacto'],
    ['ejemplo.com.mx', 'ejemplo.com.mx'],
    ['WWW.EJEMPLO.MX', 'WWW.EJEMPLO.MX'],
  ])('%s', (linea, esperado) => {
    expect(separar(L(linea)).sitioWeb).toBe(esperado);
  });

  test.each(['S.A. de C.V.', 'Av. Reforma 123', 'St. Helena, CA 94574', 'Ing. Carlos Ruiz', 'Col. Del Valle'])(
    'no toma "%s" por un sitio web',
    (linea) => {
      expect(separar(L(linea)).sitioWeb).toBe('');
    },
  );
});

describe('teléfono (regla 3)', () => {
  const telefonos = (...lineas: string[]) => separar(L(...lineas)).telefonos;

  test('internacional, tal como está escrito', () => {
    expect(telefonos('+52 55 4321 8765')).toEqual([{ tipo: 'otro', numero: '+52 55 4321 8765' }]);
  });

  test('con etiqueta: la etiqueta no entra en el número y define el tipo', () => {
    expect(telefonos('Cel. +52 55 4321 8765')).toEqual([{ tipo: 'movil', numero: '+52 55 4321 8765' }]);
    expect(telefonos('Mobile: +1 415 555 0132')).toEqual([{ tipo: 'movil', numero: '+1 415 555 0132' }]);
    expect(telefonos('Tel. +52 33 3615 0000')).toEqual([{ tipo: 'trabajo', numero: '+52 33 3615 0000' }]);
    expect(telefonos('Office +1 212 555 0148')).toEqual([{ tipo: 'trabajo', numero: '+1 212 555 0148' }]);
    expect(telefonos('Fax +1 212 555 0149')).toEqual([{ tipo: 'fax', numero: '+1 212 555 0149' }]);
  });

  test('las etiquetas se reconocen en mayúsculas y en dos idiomas', () => {
    expect(telefonos('CEL. +52 442 123 9876')[0]?.tipo).toBe('movil');
    expect(telefonos('Móvil / Mobile: +52 664 987 6543')[0]?.tipo).toBe('movil');
    expect(telefonos('Tel. / Phone: +52 664 123 4567')[0]?.tipo).toBe('trabajo');
    expect(telefonos('Of. 55 5123 4567')[0]?.tipo).toBe('trabajo');
  });

  test('local, sin prefijo de país: no se adivina el país', () => {
    expect(telefonos('Cel. 33 1234 5678')).toEqual([{ tipo: 'movil', numero: '33 1234 5678' }]);
    expect(telefonos('Tel. 91 123 45 67')).toEqual([{ tipo: 'trabajo', numero: '91 123 45 67' }]);
  });

  test('formatos con paréntesis y guiones', () => {
    expect(telefonos('Oficina: (55) 5123-4567')).toEqual([{ tipo: 'trabajo', numero: '(55) 5123-4567' }]);
    expect(telefonos('+1 (415) 555-0177')).toEqual([{ tipo: 'otro', numero: '+1 (415) 555-0177' }]);
  });

  test('varios teléfonos conservan el orden de la tarjeta', () => {
    const r = telefonos('Mobile: +1 (617) 555-0119', 'Office: +1 (617) 555-0120', 'Fax: +1 (617) 555-0121');
    expect(r.map((t) => t.tipo)).toEqual(['movil', 'trabajo', 'fax']);
  });

  test('números de distintos países (RF-11)', () => {
    for (const numero of ['+34 612 345 678', '+44 7700 900123', '+54 9 11 5555 1234', '+57 310 123 4567']) {
      expect(telefonos(numero)[0]?.numero).toBe(numero);
    }
  });

  test('un código postal o número de calle no es un teléfono', () => {
    expect(telefonos('Av. Insurgentes Sur 1234, Piso 5', 'Col. Del Valle, C.P. 03100, Ciudad de México')).toEqual([]);
    expect(telefonos('Calle 72 No. 10-34, Of. 502', 'New York, NY 10118')).toEqual([]);
  });
});

describe('texto que no se pudo clasificar (H2.5)', () => {
  test('las líneas sin sentido (ruido del OCR) se descartan', () => {
    const r = separar(L('®', '|', '~', '.'));
    expect(r.sinAsignar).toEqual([]);
  });

  test('un lema o texto desconocido queda en "sin asignar"', () => {
    expect(separar(L('www.x.com', 'Calidad que llega a tiempo')).sinAsignar).toContain('Calidad que llega a tiempo');
  });

  test('una entrada vacía no falla', () => {
    const r = separar([]);
    expect(r).toMatchObject({ nombre: '', apellido: '', empresa: '', cargo: '', correos: [], telefonos: [], sitioWeb: '', direccion: '', sinAsignar: [] });
  });
});

describe('precisión con las tarjetas de ejemplo (H2.3: ≥ 90 %)', () => {
  const resultados = tarjetas.map((t) => ({ t, r: separar(t.lineas) }));
  const porcentaje = (ids: string[]) => ((tarjetas.length - ids.length) / tarjetas.length) * 100;

  /** Ids de las tarjetas donde el campo NO coincide con lo esperado. */
  const fallos = (coincide: (e: (typeof tarjetas)[number]['esperado'], r: ReturnType<typeof separar>) => boolean) =>
    resultados.filter(({ t, r }) => !coincide(t.esperado, r)).map(({ t }) => t.id);

  test('correo', () => {
    const malas = fallos((e, r) => JSON.stringify(r.correos) === JSON.stringify(e.correos));
    expect(porcentaje(malas), `fallan: ${malas.join(', ')}`).toBeGreaterThanOrEqual(90);
  });

  test('sitio web', () => {
    const malas = fallos((e, r) => r.sitioWeb === e.sitioWeb);
    expect(porcentaje(malas), `fallan: ${malas.join(', ')}`).toBeGreaterThanOrEqual(90);
  });

  test('teléfono (los números, en el mismo orden)', () => {
    const malas = fallos(
      (e, r) =>
        JSON.stringify(r.telefonos.map((p) => soloDigitos(p.numero))) ===
        JSON.stringify(e.telefonos.map((p) => soloDigitos(p.numero))),
    );
    expect(porcentaje(malas), `fallan: ${malas.join(', ')}`).toBeGreaterThanOrEqual(90);
  });

  test('los teléfonos se devuelven tal como están escritos en la tarjeta', () => {
    const malas = fallos((e, r) => JSON.stringify(r.telefonos.map((p) => p.numero)) === JSON.stringify(e.telefonos.map((p) => p.numero)));
    expect(porcentaje(malas), `fallan: ${malas.join(', ')}`).toBeGreaterThanOrEqual(90);
  });

  // Regresión: la spec solo exige 90 % en correo, web y teléfono, pero los demás campos no deben empeorar.
  // Ojo: estas tarjetas se escribieron junto con las reglas; la precisión real se mide con tarjetas reales (T020).
  test.each(['nombre', 'apellido', 'empresa', 'cargo', 'direccion'] as const)('%s (regresión)', (campo) => {
    const malas = fallos((e, r) => r[campo] === e[campo]);
    expect(porcentaje(malas), `fallan: ${malas.join(', ')}`).toBeGreaterThanOrEqual(90);
  });

  test('tipo de teléfono (móvil, trabajo, fax)', () => {
    const malas = fallos((e, r) => JSON.stringify(r.telefonos.map((p) => p.tipo)) === JSON.stringify(e.telefonos.map((p) => p.tipo)));
    expect(porcentaje(malas), `fallan: ${malas.join(', ')}`).toBeGreaterThanOrEqual(80);
  });
});
