import { describe, expect, test } from 'vitest';
import { debeMostrarAyuda, esIos, type Entorno } from '../../src/instalacion';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15';

const iphone: Entorno = { userAgent: IPHONE, plataforma: 'iPhone', toques: 5, standalone: false, modoApp: false };

describe('esIos', () => {
  test('reconoce iPhone y iPad, aunque el iPad se presente como Mac', () => {
    expect(esIos(iphone)).toBe(true);
    expect(esIos({ userAgent: MAC, plataforma: 'MacIntel', toques: 5 })).toBe(true);
  });

  test('no confunde una Mac ni Android con iOS', () => {
    expect(esIos({ userAgent: MAC, plataforma: 'MacIntel', toques: 0 })).toBe(false);
    expect(esIos({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile', plataforma: 'Linux armv8l', toques: 5 })).toBe(false);
  });
});

describe('debeMostrarAyuda (H5.3)', () => {
  test('en iPhone, sin instalar y la primera vez, sí', () => {
    expect(debeMostrarAyuda(iphone, false)).toBe(true);
  });

  test('no se muestra si ya está instalada', () => {
    expect(debeMostrarAyuda({ ...iphone, standalone: true }, false)).toBe(false);
    expect(debeMostrarAyuda({ ...iphone, modoApp: true }, false)).toBe(false);
  });

  test('no se muestra si el usuario ya la cerró', () => {
    expect(debeMostrarAyuda(iphone, true)).toBe(false);
  });

  test('no se muestra fuera de iOS, porque los pasos son distintos', () => {
    expect(debeMostrarAyuda({ ...iphone, userAgent: MAC, plataforma: 'MacIntel', toques: 0 }, false)).toBe(false);
  });
});
