// Genera ejemplo.vcf (vCard 3.0) con acentos, ñ, escapes, foto y notas.
import { readFileSync, writeFileSync } from 'node:fs';
const foto = readFileSync(new URL('./tarjeta.jpg', import.meta.url)).toString('base64');
const fold = (l) => l.replace(/(.{75})(?=.)/g, '$1\r\n ');
const lineas = [
  'BEGIN:VCARD', 'VERSION:3.0',
  'N:Peña Núñez;María;;;', 'FN:María Peña Núñez',
  'ORG:Ejemplo\\, S.A. de C.V.', 'TITLE:Directora de Operaciones',
  'TEL;TYPE=CELL:+52 55 1234 5678', 'TEL;TYPE=WORK:+1 415 555 0100',
  'EMAIL;TYPE=INTERNET:maria@ejemplo.com', 'URL:https://www.ejemplo.com',
  'ADR;TYPE=WORK:;;Av. Reforma 123\\; Piso 4;Ciudad de México;;06600;México',
  'NOTE:Escaneado el 31/10/2026\\nDónde lo conocí: Feria de prueba\\nPrototipo T001',
  'PHOTO;ENCODING=b;TYPE=JPEG:' + foto, 'END:VCARD',
];
writeFileSync(new URL('./ejemplo.vcf', import.meta.url), lineas.map(fold).join('\r\n') + '\r\n');
