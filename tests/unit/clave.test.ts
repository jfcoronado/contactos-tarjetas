import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { borrarClave, guardarClave, leerClave } from '../../src/clave';

function almacenSimulado() {
  const datos = new Map<string, string>();
  return {
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
    removeItem: (k: string) => void datos.delete(k),
  };
}

const roto = () => {
  throw new Error('Almacenamiento no disponible');
};

describe('clave', () => {
  beforeEach(() => vi.stubGlobal('localStorage', almacenSimulado()));
  afterEach(() => vi.unstubAllGlobals());

  test('sin clave guardada devuelve vacío', () => {
    expect(leerClave()).toBe('');
  });

  test('guarda y lee la clave (H7.3)', () => {
    expect(guardarClave('sk-prueba')).toBe(true);
    expect(leerClave()).toBe('sk-prueba');
  });

  test('quita espacios y saltos de línea al pegar', () => {
    guardarClave('  sk-prueba\n');
    expect(leerClave()).toBe('sk-prueba');
  });

  test('una clave vacía no reemplaza la guardada', () => {
    guardarClave('sk-prueba');
    expect(guardarClave('   ')).toBe(false);
    expect(leerClave()).toBe('sk-prueba');
  });

  test('se puede cambiar y borrar (H7.4)', () => {
    guardarClave('sk-uno');
    guardarClave('sk-dos');
    expect(leerClave()).toBe('sk-dos');
    borrarClave();
    expect(leerClave()).toBe('');
  });

  test('si el almacenamiento falla no se rompe y avisa que no guardó', () => {
    vi.stubGlobal('localStorage', { getItem: roto, setItem: roto, removeItem: roto });
    expect(leerClave()).toBe('');
    expect(guardarClave('sk-prueba')).toBe(false);
    expect(() => borrarClave()).not.toThrow();
  });
});
