import { describe, expect, test } from 'vitest';
import { tieneNombreOEmpresa } from '../../src/contacto';
import { crearArchivo, nombreArchivo } from '../../src/entrega';

const datos = (parte: Partial<{ nombre: string; apellido: string; empresa: string }>) => ({
  nombre: '',
  apellido: '',
  empresa: '',
  ...parte,
});

describe('tieneNombreOEmpresa (H3.4)', () => {
  test('con nombre o con empresa, sí', () => {
    expect(tieneNombreOEmpresa(datos({ nombre: 'Ana' }))).toBe(true);
    expect(tieneNombreOEmpresa(datos({ empresa: 'Acme' }))).toBe(true);
  });

  test('sin ninguno de los dos, no; los espacios no cuentan y el apellido solo no basta', () => {
    expect(tieneNombreOEmpresa(datos({}))).toBe(false);
    expect(tieneNombreOEmpresa(datos({ nombre: '   ', empresa: '\n' }))).toBe(false);
    expect(tieneNombreOEmpresa(datos({ apellido: 'Ruiz' }))).toBe(false);
  });
});

describe('nombreArchivo', () => {
  test('usa nombre y apellido, con acentos', () => {
    expect(nombreArchivo(datos({ nombre: 'María José', apellido: 'Núñez', empresa: 'Acme' }))).toBe('María José Núñez.vcf');
  });

  test('sin persona usa la empresa', () => {
    expect(nombreArchivo(datos({ empresa: 'Grupo Acme S.A.' }))).toBe('Grupo Acme S.A..vcf');
  });

  test('quita caracteres no válidos, rutas y puntos iniciales', () => {
    expect(nombreArchivo(datos({ nombre: '../a/b:c*"d' }))).toBe('a b c d.vcf');
    expect(nombreArchivo(datos({ nombre: 'Ana\u0000\nRuiz' }))).toBe('Ana Ruiz.vcf');
  });

  test('si no queda nada usa "contacto"', () => {
    expect(nombreArchivo(datos({}))).toBe('contacto.vcf');
    expect(nombreArchivo(datos({ nombre: '///' }))).toBe('contacto.vcf');
  });

  test('limita el largo', () => {
    expect(nombreArchivo(datos({ nombre: 'a'.repeat(200) }))).toBe(`${'a'.repeat(60)}.vcf`);
  });
});

test('crearArchivo usa el tipo vCard y conserva acentos y ñ en UTF-8 (H4.2)', async () => {
  const archivo = crearArchivo('FN:Peña', 'x.vcf');
  expect(archivo.name).toBe('x.vcf');
  expect(archivo.type).toBe('text/vcard');
  expect(await archivo.text()).toBe('FN:Peña');
});
