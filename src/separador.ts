import type { Contacto, LineaOcr, Telefono, TipoTelefono } from './contacto';

export type Separado = Pick<
  Contacto,
  'nombre' | 'apellido' | 'empresa' | 'cargo' | 'telefonos' | 'correos' | 'sitioWeb' | 'direccion' | 'sinAsignar'
>;

// ───────────── utilidades ─────────────

/** Minúsculas y sin acentos, para comparar palabras sin importar cómo las escribió el OCR. */
const plano = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
/** Solo letras y números en minúsculas: "Café del Valle" → "cafedelvalle". */
const compacto = (s: string) => plano(s).replace(/[^a-z0-9]/g, '');
const palabras = (lista: string[]) => new RegExp(`(?<![a-z0-9])(?:${lista.join('|')})(?![a-z0-9])`);

// ───────────── reglas ─────────────

const CORREO = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

const WEB_EXPLICITO = /(?:https?:\/\/|www\.)[^\s,;]+/i;
const TLDS = 'com|net|org|edu|gob|gov|info|biz|io|app|dev|mx|es|co|ar|cl|pe|uk|us|br|ec|uy|bo|ve|cr|pa|gt|hn|sv|ni|py|de|fr|it|ca';
/** Un dominio solo, sin "www": ejemplo.com.mx. Toda la línea debe ser el dominio (con etiqueta opcional). */
const WEB_DOMINIO = new RegExp(
  `^(?:(?:web|sitio(?: web)?|url|website|p[aá]gina(?: web)?)\\s*[:.]?\\s*)?([a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:${TLDS})(?:\\.[a-z]{2})?(?:/\\S*)?)$`,
  'i',
);

/** Posible teléfono: dígitos con espacios, paréntesis, puntos y guiones, con "+" opcional. */
const TELEFONO = /(?:\+\s*)?(?:\(\s*)?\d[\d\s().-]*\d/g;
const MIN_DIGITOS_TELEFONO = 8;
const MAX_DIGITOS_TELEFONO = 15;

const ETIQUETA_FAX = palabras(['fax']);
const ETIQUETA_MOVIL = palabras(['cel(?:ular)?', 'm[o]vil', 'mob(?:ile)?', 'whatsapp']);
const ETIQUETA_TRABAJO = palabras(['tel(?:efono)?s?', 'phone', 'office', 'oficina', 'of', 'trabajo', 'work', 'conmutador']);

function tipoTelefono(prefijo: string): TipoTelefono {
  const p = plano(prefijo);
  if (ETIQUETA_FAX.test(p)) return 'fax';
  if (ETIQUETA_MOVIL.test(p)) return 'movil';
  if (ETIQUETA_TRABAJO.test(p)) return 'trabajo';
  return 'otro';
}

const PALABRAS_DIRECCION = palabras([
  'calle', 'av', 'avenida', 'blvd', 'boulevard', 'col', 'colonia', 'c\\.?p', 'cp', 'piso', 'fracc', 'fraccionamiento',
  'carretera', 'calzada', 'callejon', 'paseo', 'parque', 'nave', 'km', 'sucursal', 'privada', 'andador', 'esquina',
  'street', 'st', 'ave', 'avenue', 'suite', 'floor', 'zip', 'road', 'rd', 'court', 'lane', 'drive', 'trail', 'plaza', 'way',
]);
const INICIO_NUEVA_DIRECCION = /^(?:sucursal|branch|sede|oficina|office)\b/i;

const ROLES = palabras([
  'director', 'directora', 'gerente', 'ceo', 'cto', 'cfo', 'coo', 'cio', 'cmo', 'presidente', 'presidenta', 'president',
  'vicepresidente', 'vice president', 'vp', 'founder', 'cofounder', 'fundador', 'fundadora', 'cofundador', 'socio', 'socia',
  'partner', 'owner', 'propietario', 'propietaria', 'manager', 'jefe', 'jefa', 'head', 'lead', 'coordinador', 'coordinadora',
  'supervisor', 'supervisora', 'ejecutivo', 'ejecutiva', 'executive', 'analista', 'analyst', 'consultor', 'consultora',
  'consultant', 'asesor', 'asesora', 'advisor', 'ingeniero', 'ingeniera', 'engineer', 'arquitecto', 'arquitecta',
  'architect', 'abogado', 'abogada', 'attorney', 'lawyer', 'contador', 'contadora', 'accountant', 'medico', 'medica',
  'cardiologist', 'cardiologo', 'cardiologa', 'dentista', 'fotografo', 'fotografa', 'photographer', 'disenador', 'disenadora',
  'designer', 'profesor', 'profesora', 'professor', 'investigador', 'investigadora', 'researcher', 'desarrollador',
  'desarrolladora', 'developer', 'programador', 'programadora', 'especialista', 'specialist', 'representante',
  'representative', 'asistente', 'assistant', 'secretaria', 'vendedor', 'vendedora', 'salesperson', 'agente', 'agent',
  'tecnico', 'tecnica', 'technician',
]);

const EMPRESA_LEGAL = new RegExp(
  [
    's\\.?\\s?a\\.?\\s?p\\.?\\s?i\\.?', 's\\.?\\s?a\\.?\\s?s\\.?', 's\\.?\\s?a\\.?(?:\\s*de\\s*c\\.?\\s?v\\.?)?',
    's\\.?\\s?l\\.?', 's\\.?\\s?de\\s?r\\.?\\s?l\\.?', 'inc', 'llc', 'ltd', 'ltda', 'gmbh', 'corp', 'co', 'cia', 'company',
  ]
    .map((t) => `(?<![a-z0-9])${t}(?![a-z0-9])`)
    .join('|'),
  'i',
);
const EMPRESA_PALABRAS = palabras([
  'grupo', 'group', 'asociados', 'associates', 'clinica', 'clinic', 'hospital', 'universidad', 'university', 'instituto',
  'institute', 'colegio', 'laboratorio', 'laboratorios', 'despacho', 'bufete', 'consultoria', 'consulting', 'ferreteria',
  'restaurante', 'estudio', 'studio', 'fundacion', 'foundation', 'asociacion', 'cooperativa', 'agencia', 'agency',
  'transportes', 'logistica', 'logistics', 'constructora', 'industrias', 'corporacion', 'banco', 'bank', 'technologies',
  'tecnologias', 'solutions', 'soluciones', 'systems', 'sistemas', 'capital', 'holdings', 'enterprises',
]);
/** Dominios de correo gratuitos: no dicen nada de la empresa. */
const DOMINIOS_GENERICOS = new Set(['gmail', 'hotmail', 'outlook', 'yahoo', 'icloud', 'live', 'msn', 'protonmail', 'aol']);

const TITULOS = /^(?:(?:ing|lic|dr|dra|prof|arq|mtro|mtra|sr|sra|srita|mr|mrs|ms|miss|ph\.?d)\.?\s+)+/i;
const SUFIJOS = /(?:[,\s]+(?:MD|M\.D\.|PhD|Ph\.D\.|Jr\.?|Sr\.?|II|III|IV|Esq\.?))+\s*$/i;
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'van', 'von', 'der', 'da', 'di', 'do', 'dos', 'das', 'le']);
/** Segundos nombres frecuentes: "Ana Lucía Torres" es nombre "Ana Lucía", no apellido "Lucía Torres". */
const SEGUNDOS_NOMBRES = new Set(
  ['maria', 'jose', 'luis', 'carlos', 'angel', 'antonio', 'alberto', 'miguel', 'alan', 'elena', 'lucia', 'fernanda', 'guadalupe',
    'isabel', 'eugenia', 'alejandra', 'patricia', 'eduardo', 'alexander', 'andres', 'david', 'james', 'john', 'lee', 'marie', 'ann', 'anne'],
);
const NOMBRE_VALIDO = /^\p{L}[\p{L}'’.-]*(?:\s+\p{L}[\p{L}'’.-]*)*$/u;
const MAX_PALABRAS_NOMBRE = 5;
/** El nombre debe ser casi tan alto como la línea más alta de la tarjeta. */
const FRACCION_ALTURA_NOMBRE = 0.7;
/** Dos líneas de nombre pegadas con alturas parecidas se unen (nombre y apellido en renglones distintos). */
const TOLERANCIA_ALTURA = 0.1;

// ───────────── nombre y apellido ─────────────

/** Devuelve las palabras del nombre si la línea parece un nombre de persona; si no, null. */
function palabrasDeNombre(texto: string): string[] | null {
  const limpio = texto.replace(TITULOS, '').replace(SUFIJOS, '').replace(/[,.\s]+$/, '').trim();
  if (!limpio || !NOMBRE_VALIDO.test(limpio)) return null;
  const todas = limpio.split(/\s+/);
  const importantes = todas.filter((p) => !PARTICULAS.has(plano(p)));
  if (importantes.length < 2 || importantes.length > MAX_PALABRAS_NOMBRE) return null;
  if (!importantes.every((p) => /^\p{Lu}/u.test(p))) return null;
  return todas;
}

/** Agrupa las partículas con la palabra que sigue: "de la Fuente" cuenta como una sola pieza. */
function piezas(todas: string[]): string[] {
  const resultado: string[] = [];
  let pendiente: string[] = [];
  for (const p of todas) {
    if (PARTICULAS.has(plano(p)) && resultado.length + pendiente.length > 0) {
      pendiente.push(p);
    } else {
      resultado.push([...pendiente, p].join(' '));
      pendiente = [];
    }
  }
  if (pendiente.length) resultado.push(pendiente.join(' '));
  return resultado;
}

function partirNombre(todas: string[]): { nombre: string; apellido: string } {
  const p = piezas(todas);
  if (p.length <= 1) return { nombre: p.join(' '), apellido: '' };
  let cuantosNombres: number;
  if (p.length === 2) cuantosNombres = 1;
  else if (p.length === 3) cuantosNombres = SEGUNDOS_NOMBRES.has(plano(p[1] ?? '')) ? 2 : 1;
  else cuantosNombres = 2;
  return { nombre: p.slice(0, cuantosNombres).join(' '), apellido: p.slice(cuantosNombres).join(' ') };
}

// ───────────── separador ─────────────

interface Linea {
  texto: string;
  altura: number;
  usada: boolean;
}

function quitarFinal(s: string): string {
  return s.replace(/[.,;:)\]]+$/, '');
}

export function separar(entrada: LineaOcr[]): Separado {
  // Se descartan las líneas sin sentido (logos y manchas que el OCR deja como "®", "|", "~").
  const lineas: Linea[] = entrada
    .map((l) => ({ texto: l.texto.replace(/\s+/g, ' ').trim(), altura: l.altura, usada: false }))
    .filter((l) => (l.texto.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2);

  const correos: string[] = [];
  const telefonos: Telefono[] = [];
  const webs: string[] = [];

  // 1–3. Correo, sitio web y teléfono: datos con forma muy clara.
  for (const linea of lineas) {
    let resto = linea.texto;

    for (const c of resto.match(CORREO) ?? []) {
      correos.push(c);
      linea.usada = true;
    }
    resto = resto.replace(CORREO, ' ');

    const web = WEB_EXPLICITO.exec(resto);
    if (web) {
      webs.push(quitarFinal(web[0]));
      linea.usada = true;
      resto = resto.replace(web[0], ' ');
    }

    let desde = 0;
    let restoSinTelefonos = '';
    for (const m of resto.matchAll(TELEFONO)) {
      const numero = m[0].trim();
      const digitos = numero.replace(/\D/g, '').length;
      if (digitos < MIN_DIGITOS_TELEFONO || digitos > MAX_DIGITOS_TELEFONO) continue;
      const inicio = m.index ?? 0;
      telefonos.push({ tipo: tipoTelefono(resto.slice(desde, inicio)), numero });
      restoSinTelefonos += resto.slice(desde, inicio);
      desde = inicio + m[0].length;
      linea.usada = true;
    }
    resto = restoSinTelefonos + resto.slice(desde);

    if (!linea.usada) {
      const solo = WEB_DOMINIO.exec(resto.trim());
      if (solo?.[1] && !resto.includes('@')) {
        webs.push(quitarFinal(solo[1]));
        linea.usada = true;
      }
    }
  }

  // 7. Dirección: líneas con número y palabras de calle; las líneas pegadas debajo (ciudad, código postal) la continúan.
  const direcciones: string[] = [];
  let enDireccion = false;
  for (const linea of lineas) {
    if (linea.usada) {
      enDireccion = false;
      continue;
    }
    const p = plano(linea.texto);
    const esInicio = /\d/.test(p) && PALABRAS_DIRECCION.test(p);
    const esContinuacion = enDireccion && !ROLES.test(p) && (/\d/.test(p) || p.includes(','));
    if (!esInicio && !esContinuacion) {
      enDireccion = false;
      continue;
    }
    if (direcciones.length > 0 && INICIO_NUEVA_DIRECCION.test(linea.texto)) direcciones.push(linea.texto);
    else if (direcciones.length === 0) direcciones.push(linea.texto);
    else direcciones[direcciones.length - 1] += `, ${linea.texto}`;
    linea.usada = true;
    enDireccion = true;
  }

  // 4. Cargo: la primera línea con una palabra de puesto.
  const cargo = lineas.find((l) => !l.usada && ROLES.test(plano(l.texto)));
  if (cargo) cargo.usada = true;

  // 5. Empresa: sufijo legal, palabra típica de negocio o parecido con el dominio del correo/web.
  const dominios = [...correos.map((c) => c.split('@')[1] ?? ''), ...webs.map((w) => w.replace(/^(?:https?:\/\/)?(?:www\.)?/i, ''))]
    .map((d) => compacto(d.split('/')[0]?.split('.')[0] ?? ''))
    .filter((d) => d.length >= 4 && !DOMINIOS_GENERICOS.has(d));
  const esEmpresa = (texto: string) => {
    const p = plano(texto);
    return EMPRESA_LEGAL.test(p) || EMPRESA_PALABRAS.test(p) || dominios.some((d) => compacto(texto).includes(d));
  };
  const empresa = lineas.find((l) => !l.usada && esEmpresa(l.texto));
  if (empresa) empresa.usada = true;

  // 6. Nombre: la(s) línea(s) con 2 a 5 palabras capitalizadas y de letra grande.
  const alturaMaxima = Math.max(0, ...lineas.map((l) => l.altura));
  const candidatas = lineas
    .map((linea, i) => ({ linea, i, palabras: linea.usada ? null : palabrasDeNombre(linea.texto) }))
    .filter((c) => c.palabras && c.linea.altura >= alturaMaxima * FRACCION_ALTURA_NOMBRE);
  let nombre = { nombre: '', apellido: '' };
  const primera = candidatas.reduce<(typeof candidatas)[number] | undefined>(
    (mejor, c) => (!mejor || c.linea.altura > mejor.linea.altura * (1 + TOLERANCIA_ALTURA) ? c : mejor),
    undefined,
  );
  if (primera?.palabras) {
    const grupo = [primera];
    const siguiente = candidatas.find(
      (c) => c.i === primera.i + 1 && Math.abs(c.linea.altura - primera.linea.altura) <= primera.linea.altura * TOLERANCIA_ALTURA,
    );
    if (siguiente?.palabras) grupo.push(siguiente);
    nombre = partirNombre(grupo.flatMap((c) => c.palabras ?? []));
    for (const c of grupo) c.linea.usada = true;
  }

  return {
    ...nombre,
    empresa: empresa?.texto ?? '',
    cargo: cargo?.texto ?? '',
    telefonos,
    correos,
    sitioWeb: webs[0] ?? '',
    direccion: direcciones.join('\n'),
    // Lo que sobra (y cualquier sitio web de más) se muestra aparte para que el usuario lo copie donde quiera.
    sinAsignar: [...webs.slice(1), ...lineas.filter((l) => !l.usada).map((l) => l.texto)],
  };
}
