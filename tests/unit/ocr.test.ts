import { describe, expect, test } from 'vitest';
import { hayTexto, lineasDePagina, type PaginaOcr } from '../../src/ocr';

const linea = (text: string, y0: number, y1: number, row_height?: number) => ({
  text,
  bbox: { y0, y1 },
  rowAttributes: row_height === undefined ? undefined : { row_height },
});

describe('lineasDePagina', () => {
  test('aplana bloques y párrafos en líneas, en orden', () => {
    const pagina: PaginaOcr = {
      blocks: [
        { paragraphs: [{ lines: [linea('Carlos Ruiz\n', 0, 60, 52), linea('Director', 70, 100, 28)] }] },
        { paragraphs: [{ lines: [linea('  carlos@x.com ', 120, 150, 26)] }] },
      ],
    };
    expect(lineasDePagina(pagina)).toEqual([
      { texto: 'Carlos Ruiz', altura: 52 },
      { texto: 'Director', altura: 28 },
      { texto: 'carlos@x.com', altura: 26 },
    ]);
  });

  test('sin altura de renglón usa el alto del recuadro', () => {
    expect(lineasDePagina({ blocks: [{ paragraphs: [{ lines: [linea('Hola', 10, 40)] }] }] })).toEqual([
      { texto: 'Hola', altura: 30 },
    ]);
  });

  test('descarta líneas vacías y tolera una página sin bloques', () => {
    expect(lineasDePagina({ blocks: [{ paragraphs: [{ lines: [linea('   ', 0, 10)] }] }] })).toEqual([]);
    expect(lineasDePagina({ blocks: null })).toEqual([]);
  });
});

describe('hayTexto (H2.4)', () => {
  test('solo manchas no cuenta como texto', () => {
    expect(hayTexto([{ texto: '~', altura: 10 }, { texto: '|', altura: 10 }])).toBe(false);
    expect(hayTexto([])).toBe(false);
  });

  test('una línea con letras sí', () => {
    expect(hayTexto([{ texto: 'Ana', altura: 20 }])).toBe(true);
  });
});
