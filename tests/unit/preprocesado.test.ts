import { describe, expect, test } from 'vitest';
import { aGrises, medidas } from '../../src/preprocesado';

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

describe('aGrises', () => {
  test('convierte cada píxel a su luminancia y conserva la transparencia', () => {
    const datos = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 128, 255, 255, 255, 255]);
    aGrises(datos);
    expect([...datos]).toEqual([76, 76, 76, 255, 150, 150, 150, 128, 255, 255, 255, 255]);
  });
});
