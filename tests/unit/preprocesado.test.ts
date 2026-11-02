import { describe, expect, test } from 'vitest';
import { medidas } from '../../src/preprocesado';

describe('medidas', () => {
  test('reduce una foto de iPhone para que el lado largo sea el máximo', () => {
    expect(medidas(4032, 3024, 2000)).toEqual({ ancho: 2000, alto: 1500 });
    expect(medidas(3024, 4032, 2000)).toEqual({ ancho: 1500, alto: 2000 });
  });

  test('nunca agranda una imagen pequeña', () => {
    expect(medidas(800, 600, 2000)).toEqual({ ancho: 800, alto: 600 });
  });

  test('no devuelve medidas de cero', () => {
    expect(medidas(10000, 1, 600)).toEqual({ ancho: 600, alto: 1 });
  });
});
