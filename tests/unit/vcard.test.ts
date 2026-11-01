import { describe, expect, test } from 'vitest';
import type { Contacto } from '../../src/contacto';
import { blobABase64, generarVCard } from '../../src/vcard';
import { tarjetas } from '../fixtures/tarjetas';

const FECHA = new Date(2026, 9, 31); // 31/10/2026 (los meses empiezan en 0)

function contacto(parcial: Partial<Contacto> = {}): Contacto {
  return {
    nombre: 'María',
    apellido: 'Peña Núñez',
    empresa: '',
    cargo: '',
    telefonos: [],
    correos: [],
    sitioWeb: '',
    direccion: '',
    dondeLoConoci: '',
    notas: '',
    foto: null,
    sinAsignar: [],
    ...parcial,
  };
}

/** Deshace el plegado de líneas (RFC 2425): una línea que empieza con espacio continúa la anterior. */
const desplegar = (vcf: string) => vcf.replace(/\r\n[ \t]/g, '');
/** Líneas lógicas ya desplegadas, sin la línea final vacía. */
const lineas = (vcf: string) => desplegar(vcf).split('\r\n').filter(Boolean);
const generar = (c: Contacto, extra: { fotoBase64?: string } = {}) =>
  lineas(generarVCard(c, { fecha: FECHA, ...extra }));

describe('estructura (RF-05)', () => {
  test('es una vCard 3.0 con saltos de línea CRLF', () => {
    const vcf = generarVCard(contacto(), { fecha: FECHA });
    expect(vcf.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n')).toBe(true);
    expect(vcf.endsWith('END:VCARD\r\n')).toBe(true);
    expect(vcf.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
  });

  test('incluye el nombre estructurado (N) y el nombre completo (FN)', () => {
    const l = generar(contacto());
    expect(l).toContain('N:Peña Núñez;María;;;');
    expect(l).toContain('FN:María Peña Núñez');
  });

  test('omite los campos vacíos', () => {
    const texto = generar(contacto()).join('\n');
    for (const campo of ['ORG', 'TITLE', 'TEL', 'EMAIL', 'URL', 'ADR', 'PHOTO']) {
      expect(texto).not.toMatch(new RegExp(`^${campo}[;:]`, 'm'));
    }
  });

  test('quita espacios sobrantes en los campos', () => {
    const l = generar(contacto({ nombre: '  Ana ', apellido: ' Ruiz  ', cargo: ' Gerente ' }));
    expect(l).toContain('N:Ruiz;Ana;;;');
    expect(l).toContain('TITLE:Gerente');
  });
});

describe('acentos y "ñ" (H4.2)', () => {
  test('se conservan tal cual en UTF-8', () => {
    const l = generar(contacto({ empresa: 'Pequeña Industria Ñandú', direccion: 'Calle Alcalá 45, Mérida' }));
    expect(l).toContain('FN:María Peña Núñez');
    expect(l).toContain('ORG:Pequeña Industria Ñandú');
    expect(l.find((x) => x.startsWith('ADR'))).toContain('Alcalá 45\\, Mérida');
  });
});

describe('escape de caracteres especiales', () => {
  test('escapa comas y punto y coma', () => {
    const l = generar(contacto({ empresa: 'Ejemplo, S.A. de C.V.', cargo: 'Ventas; Mercadeo' }));
    expect(l).toContain('ORG:Ejemplo\\, S.A. de C.V.');
    expect(l).toContain('TITLE:Ventas\\; Mercadeo');
  });

  test('escapa la diagonal invertida', () => {
    expect(generar(contacto({ cargo: 'A\\B' }))).toContain('TITLE:A\\\\B');
  });

  test('convierte los saltos de línea en \\n', () => {
    const l = generar(contacto({ notas: 'uno\ndos\r\ntres' }));
    expect(l.find((x) => x.startsWith('NOTE'))).toContain('uno\\ndos\\ntres');
  });

  test('el nombre con punto y coma o coma no rompe N', () => {
    const l = generar(contacto({ nombre: 'Ana, María', apellido: 'Gil;Soto' }));
    expect(l).toContain('N:Gil\\;Soto;Ana\\, María;;;');
  });
});

describe('teléfonos (RF-05)', () => {
  test('cada teléfono lleva su tipo', () => {
    const l = generar(
      contacto({
        telefonos: [
          { tipo: 'movil', numero: '+52 55 4321 8765' },
          { tipo: 'trabajo', numero: '55 5123 4567' },
          { tipo: 'fax', numero: '+1 212 555 0149' },
          { tipo: 'otro', numero: '01 800 123 4567' },
        ],
      }),
    );
    expect(l).toContain('TEL;TYPE=CELL:+52 55 4321 8765');
    expect(l).toContain('TEL;TYPE=WORK:55 5123 4567');
    expect(l).toContain('TEL;TYPE=WORK,FAX:+1 212 555 0149');
    expect(l).toContain('TEL;TYPE=VOICE:01 800 123 4567');
  });

  test('conserva el orden y no pierde ninguno', () => {
    const numeros = ['1', '2', '3'].map((n) => ({ tipo: 'otro' as const, numero: `+52 55 0000 000${n}` }));
    const tel = generar(contacto({ telefonos: numeros })).filter((x) => x.startsWith('TEL'));
    expect(tel).toHaveLength(3);
    expect(tel.map((x) => x.split(':')[1])).toEqual(numeros.map((n) => n.numero));
  });

  test('ignora teléfonos vacíos', () => {
    const l = generar(contacto({ telefonos: [{ tipo: 'movil', numero: '  ' }] }));
    expect(l.some((x) => x.startsWith('TEL'))).toBe(false);
  });
});

describe('correos, sitio web y dirección', () => {
  test('varios correos', () => {
    const l = generar(contacto({ correos: ['a@x.com', 'b@y.mx'] }));
    expect(l).toContain('EMAIL;TYPE=INTERNET:a@x.com');
    expect(l).toContain('EMAIL;TYPE=INTERNET:b@y.mx');
  });

  test('al sitio web sin esquema se le agrega https://', () => {
    expect(generar(contacto({ sitioWeb: 'www.ejemplo.com' }))).toContain('URL:https://www.ejemplo.com');
    expect(generar(contacto({ sitioWeb: 'ejemplo.com.mx' }))).toContain('URL:https://ejemplo.com.mx');
  });

  test('un sitio web con http:// se deja como está', () => {
    expect(generar(contacto({ sitioWeb: 'http://www.ejemplo.com' }))).toContain('URL:http://www.ejemplo.com');
  });

  test('la dirección va en el campo ADR', () => {
    const l = generar(contacto({ direccion: 'Av. Reforma 123; Piso 4, Ciudad de México' }));
    expect(l).toContain('ADR;TYPE=WORK:;;Av. Reforma 123\\; Piso 4\\, Ciudad de México;;;;');
  });

  test('varias direcciones (una por línea) generan varios ADR', () => {
    const l = generar(contacto({ direccion: 'Calle Uno 1\nCalle Dos 2' }));
    expect(l.filter((x) => x.startsWith('ADR'))).toEqual([
      'ADR;TYPE=WORK:;;Calle Uno 1;;;;',
      'ADR;TYPE=WORK:;;Calle Dos 2;;;;',
    ]);
  });
});

describe('persona o empresa (H3.4)', () => {
  test('sin persona, el contacto se muestra como la empresa', () => {
    const l = generar(contacto({ nombre: '', apellido: '', empresa: 'Ferretería El Tornillo' }));
    expect(l).toContain('N:;;;;');
    expect(l).toContain('FN:Ferretería El Tornillo');
    expect(l).toContain('ORG:Ferretería El Tornillo');
    expect(l).toContain('X-ABShowAs:COMPANY');
  });

  test('con persona no se marca como empresa', () => {
    expect(generar(contacto({ empresa: 'ACME' })).join('\n')).not.toContain('X-ABShowAs');
  });

  test('solo nombre, sin apellido', () => {
    const l = generar(contacto({ nombre: 'Madonna', apellido: '' }));
    expect(l).toContain('N:;Madonna;;;');
    expect(l).toContain('FN:Madonna');
  });

  test('sin nombre ni empresa lanza un error', () => {
    expect(() => generarVCard(contacto({ nombre: '', apellido: ' ' }), { fecha: FECHA })).toThrow(/nombre o empresa/i);
  });
});

describe('notas (H4.5, RF-13)', () => {
  const nota = (c: Contacto) => generar(c).find((x) => x.startsWith('NOTE:'));

  test('siempre dice cuándo se escaneó, con día/mes/año', () => {
    expect(nota(contacto())).toBe('NOTE:Escaneado el 31/10/2026');
  });

  test('la fecha lleva ceros a la izquierda', () => {
    const vcf = lineas(generarVCard(contacto(), { fecha: new Date(2027, 0, 5) }));
    expect(vcf).toContain('NOTE:Escaneado el 05/01/2027');
  });

  test('agrega "Dónde lo conocí" y luego las notas del usuario', () => {
    const n = nota(contacto({ dondeLoConoci: 'Feria de Guadalajara', notas: 'Pedir catálogo' }));
    expect(n).toBe('NOTE:Escaneado el 31/10/2026\\nDónde lo conocí: Feria de Guadalajara\\nPedir catálogo');
  });

  test('omite "Dónde lo conocí" si está vacío', () => {
    expect(nota(contacto({ notas: 'Pedir catálogo' }))).toBe('NOTE:Escaneado el 31/10/2026\\nPedir catálogo');
  });

  test('escapa comas en "Dónde lo conocí"', () => {
    expect(nota(contacto({ dondeLoConoci: 'Café, Roma' }))).toContain('Dónde lo conocí: Café\\, Roma');
  });
});

describe('foto (RF-12, H4.4)', () => {
  const foto = btoa('foto-de-prueba-'.repeat(40));

  test('se incluye como PHOTO en base64 JPEG', () => {
    const l = generar(contacto(), { fotoBase64: foto });
    expect(l).toContain(`PHOTO;ENCODING=b;TYPE=JPEG:${foto}`);
  });

  test('sin foto no hay PHOTO', () => {
    expect(generar(contacto()).some((x) => x.startsWith('PHOTO'))).toBe(false);
  });

  test('blobABase64 convierte un Blob', async () => {
    const blob = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00])], { type: 'image/jpeg' });
    expect(await blobABase64(blob)).toBe('/9j/4AA=');
  });
});

describe('plegado de líneas (máx. 75 bytes)', () => {
  const octetos = (s: string) => new TextEncoder().encode(s).length;

  test('ninguna línea física supera 75 bytes, ni con foto ni con acentos', () => {
    const foto = btoa('x'.repeat(5000));
    const vcf = generarVCard(
      contacto({ notas: 'ñandú '.repeat(80), direccion: 'Callejón de los Árboles Ñoños '.repeat(10) }),
      { fecha: FECHA, fotoBase64: foto },
    );
    for (const linea of vcf.split('\r\n')) expect(octetos(linea)).toBeLessThanOrEqual(75);
  });

  test('las líneas plegadas empiezan con un espacio y se pueden volver a unir', () => {
    const foto = btoa('y'.repeat(300));
    const vcf = generarVCard(contacto(), { fecha: FECHA, fotoBase64: foto });
    expect(vcf).toMatch(/\r\n [A-Za-z0-9+/=]/);
    expect(lineas(vcf)).toContain(`PHOTO;ENCODING=b;TYPE=JPEG:${foto}`);
  });

  test('nunca parte un carácter de varios bytes a la mitad', () => {
    const vcf = generarVCard(contacto({ notas: 'ñ'.repeat(200) }), { fecha: FECHA });
    expect(desplegar(vcf)).toContain('ñ'.repeat(200));
    expect(vcf).not.toContain('�');
  });
});

describe('con las tarjetas de ejemplo', () => {
  const conPersonaOEmpresa = tarjetas.filter((t) => t.esperado.nombre || t.esperado.apellido || t.esperado.empresa);

  test.each(conPersonaOEmpresa.map((t) => [t.id, t] as const))('%s', (_id, t) => {
    const { sinAsignar: _ignorado, ...datos } = t.esperado;
    const c = contacto({ ...datos, sinAsignar: [] });
    const vcf = generarVCard(c, { fecha: FECHA });
    const logicas = lineas(vcf);

    expect(logicas[0]).toBe('BEGIN:VCARD');
    expect(logicas.at(-1)).toBe('END:VCARD');
    expect(logicas.filter((x) => x.startsWith('TEL'))).toHaveLength(t.esperado.telefonos.length);
    expect(logicas.filter((x) => x.startsWith('EMAIL'))).toHaveLength(t.esperado.correos.length);
    for (const correo of t.esperado.correos) expect(logicas).toContain(`EMAIL;TYPE=INTERNET:${correo}`);
    for (const p of t.esperado.telefonos) expect(vcf).toContain(p.numero);
    for (const linea of vcf.split('\r\n')) expect(new TextEncoder().encode(linea).length).toBeLessThanOrEqual(75);
  });
});
