import { expect, test } from 'vitest';
import { TITULO } from '../../src/titulo';

test('el título de la app está definido', () => {
  expect(TITULO).toBe('Contactos desde Tarjetas');
});
