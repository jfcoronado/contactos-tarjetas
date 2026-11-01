import type { Contacto, TipoTelefono } from './contacto';

export interface OpcionesVCard {
  /** Fecha de escaneo, que se escribe en las notas. */
  fecha: Date;
  /** Foto del contacto: JPEG ya reducido y codificado en base64 (ver `blobABase64`). */
  fotoBase64?: string;
}

const TIPO_TELEFONO: Record<TipoTelefono, string> = {
  movil: 'CELL',
  trabajo: 'WORK',
  fax: 'WORK,FAX',
  otro: 'VOICE',
};

const MAX_OCTETOS = 75;

/** Escapa un valor de texto: \ ; , y los saltos de línea (RFC 2426). */
function escapar(valor: string): string {
  return valor.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
}

function fechaCorta(fecha: Date): string {
  const dd = String(fecha.getDate()).padStart(2, '0');
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${fecha.getFullYear()}`;
}

/**
 * Parte una línea en trozos de máximo 75 bytes (UTF-8). Los trozos siguientes
 * empiezan con un espacio, que cuenta dentro del límite. Nunca corta un carácter a la mitad.
 */
function plegar(linea: string): string {
  const codificador = new TextEncoder();
  const partes: string[] = [];
  let actual = '';
  let bytes = 0;
  for (const caracter of linea) {
    const largo = codificador.encode(caracter).length;
    const limite = partes.length === 0 ? MAX_OCTETOS : MAX_OCTETOS - 1;
    if (bytes + largo > limite) {
      partes.push(actual);
      actual = '';
      bytes = 0;
    }
    actual += caracter;
    bytes += largo;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}

function conEsquema(url: string): string {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`;
}

/** Convierte un Contacto en texto vCard 3.0 (UTF-8, saltos de línea CRLF). */
export function generarVCard(c: Contacto, { fecha, fotoBase64 }: OpcionesVCard): string {
  const nombre = c.nombre.trim();
  const apellido = c.apellido.trim();
  const empresa = c.empresa.trim();
  if (!nombre && !apellido && !empresa) {
    throw new Error('Falta nombre o empresa para crear el contacto.');
  }
  const esEmpresa = !nombre && !apellido;

  const lineas: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];
  lineas.push(`N:${escapar(apellido)};${escapar(nombre)};;;`);
  lineas.push(`FN:${escapar(esEmpresa ? empresa : [nombre, apellido].filter(Boolean).join(' '))}`);
  if (empresa) lineas.push(`ORG:${escapar(empresa)}`);
  if (esEmpresa) lineas.push('X-ABShowAs:COMPANY');

  const cargo = c.cargo.trim();
  if (cargo) lineas.push(`TITLE:${escapar(cargo)}`);

  for (const t of c.telefonos) {
    const numero = t.numero.trim();
    if (numero) lineas.push(`TEL;TYPE=${TIPO_TELEFONO[t.tipo]}:${escapar(numero)}`);
  }
  for (const correo of c.correos) {
    const limpio = correo.trim();
    if (limpio) lineas.push(`EMAIL;TYPE=INTERNET:${limpio}`);
  }
  const web = c.sitioWeb.trim();
  if (web) lineas.push(`URL:${conEsquema(web)}`);

  for (const direccion of c.direccion.split(/\r?\n/)) {
    const limpia = direccion.trim();
    if (limpia) lineas.push(`ADR;TYPE=WORK:;;${escapar(limpia)};;;;`);
  }

  const notas = [`Escaneado el ${fechaCorta(fecha)}`];
  const donde = c.dondeLoConoci.trim();
  if (donde) notas.push(`Dónde lo conocí: ${donde}`);
  const extra = c.notas.trim();
  if (extra) notas.push(extra);
  lineas.push(`NOTE:${escapar(notas.join('\n'))}`);

  if (fotoBase64) lineas.push(`PHOTO;ENCODING=b;TYPE=JPEG:${fotoBase64}`);

  lineas.push('END:VCARD');
  return lineas.map(plegar).join('\r\n') + '\r\n';
}

/** Codifica un Blob (la foto reducida) en base64, para el campo PHOTO. */
export async function blobABase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binario);
}
