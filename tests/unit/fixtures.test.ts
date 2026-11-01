import { describe, expect, test } from 'vitest';
import { tarjetas } from '../fixtures/tarjetas';

const texto = (t: (typeof tarjetas)[number]) => t.lineas.map((x) => x.texto).join('\n');
const soloDigitos = (s: string) => s.replace(/\D/g, '');

describe('tarjetas de ejemplo (T005)', () => {
  test('hay entre 15 y 20, con ids únicos', () => {
    expect(tarjetas.length).toBeGreaterThanOrEqual(15);
    expect(tarjetas.length).toBeLessThanOrEqual(20);
    expect(new Set(tarjetas.map((t) => t.id)).size).toBe(tarjetas.length);
  });

  test('cubren español, inglés y dos idiomas a la vez (RF-10)', () => {
    const idiomas = new Set(tarjetas.map((t) => t.idioma));
    expect(idiomas).toEqual(new Set(['es', 'en', 'es+en']));
  });

  test('cubren los casos límite de la spec', () => {
    const casos = new Set(tarjetas.flatMap((t) => t.casos));
    for (const caso of [
      'título',
      'nombre compuesto',
      'fax',
      'varios teléfonos',
      'varias direcciones',
      'teléfono internacional',
      'teléfono local',
      'dos idiomas',
      'fondo oscuro',
      'sin texto reconocible',
    ]) {
      expect(casos, `falta un ejemplo para: ${caso}`).toContain(caso);
    }
  });

  test('incluyen teléfonos de varios países (RF-11)', () => {
    const prefijos = new Set(
      tarjetas.flatMap((t) => t.esperado.telefonos.map((p) => /^\+(\d{1,3})/.exec(p.numero)?.[1])),
    );
    for (const pais of ['52', '1', '34', '44', '54', '57']) expect(prefijos).toContain(pais);
  });

  describe.each(tarjetas.map((t) => [t.id, t] as const))('%s', (_id, t) => {
    test('lo esperado está realmente escrito en las líneas', () => {
      const todo = texto(t);
      for (const p of t.esperado.telefonos) {
        expect(soloDigitos(todo), `teléfono ${p.numero}`).toContain(soloDigitos(p.numero));
      }
      for (const c of t.esperado.correos) expect(todo.toLowerCase()).toContain(c.toLowerCase());
      if (t.esperado.sitioWeb) expect(todo.toLowerCase()).toContain(t.esperado.sitioWeb.toLowerCase());
      for (const s of t.esperado.sinAsignar ?? []) expect(todo).toContain(s);
    });

    test('tiene líneas con altura positiva', () => {
      for (const linea of t.lineas) expect(linea.altura).toBeGreaterThan(0);
    });
  });
});
