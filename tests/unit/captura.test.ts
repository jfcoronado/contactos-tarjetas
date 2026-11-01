import { expect, test } from 'vitest';
import { esImagen } from '../../src/captura';

test('acepta fotos y rechaza otros archivos', () => {
  expect(esImagen(new File([''], 'IMG_0001.JPG', { type: 'image/jpeg' }))).toBe(true);
  expect(esImagen(new File([''], 'IMG_0002.HEIC', { type: '' }))).toBe(true);
  expect(esImagen(new File([''], 'notas.pdf', { type: 'application/pdf' }))).toBe(false);
});
