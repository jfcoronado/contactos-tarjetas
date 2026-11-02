// Pantalla Revisar (T014): la foto y los campos editables (H3). Todo lo leído de la tarjeta
// se coloca como valor de un campo o con textContent: nunca se interpreta como HTML.
import type { Contacto, DatosTarjeta, Telefono, TipoTelefono } from '../contacto';

export interface DatosRevisar {
  foto: string;
  /** null para llenar a mano. */
  datos: DatosTarjeta | null;
  /** La foto no tenía texto reconocible (H2.4). */
  sinTexto: boolean;
}

const TIPOS: readonly [TipoTelefono, string][] = [
  ['movil', 'Móvil'],
  ['trabajo', 'Trabajo'],
  ['fax', 'Fax'],
  ['otro', 'Otro'],
];

function obtener<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
}

function botonBorrar(descripcion: string, fila: HTMLElement): HTMLButtonElement {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'borrar';
  boton.textContent = '✕';
  boton.setAttribute('aria-label', descripcion);
  boton.addEventListener('click', () => fila.remove());
  return boton;
}

function agregarTelefono({ tipo, numero }: Telefono): void {
  const fila = document.createElement('div');
  fila.className = 'fila';

  const selector = document.createElement('select');
  selector.className = 'campo tipo-telefono';
  selector.setAttribute('aria-label', 'Tipo de teléfono');
  for (const [valor, etiqueta] of TIPOS) selector.add(new Option(etiqueta, valor));
  selector.value = tipo;

  const entrada = document.createElement('input');
  entrada.className = 'campo';
  entrada.type = 'tel';
  entrada.value = numero;
  entrada.setAttribute('aria-label', 'Número de teléfono');

  fila.append(selector, entrada, botonBorrar('Borrar teléfono', fila));
  obtener('telefonos').append(fila);
}

function agregarCorreo(correo: string): void {
  const fila = document.createElement('div');
  fila.className = 'fila';

  const entrada = document.createElement('input');
  entrada.className = 'campo';
  entrada.type = 'email';
  entrada.autocapitalize = 'off';
  entrada.spellcheck = false;
  entrada.value = correo;
  entrada.setAttribute('aria-label', 'Correo');

  fila.append(entrada, botonBorrar('Borrar correo', fila));
  obtener('correos').append(fila);
}

/** Conecta los botones de la pantalla; se llama una sola vez. */
export function iniciarRevisar(): void {
  obtener('agregar-telefono').addEventListener('click', () => agregarTelefono({ tipo: 'movil', numero: '' }));
  obtener('agregar-correo').addEventListener('click', () => agregarCorreo(''));
  const foto = obtener('foto-revisar');
  foto.addEventListener('click', () => foto.classList.toggle('ampliada'));
}

/** Llena la pantalla desde cero: no queda nada de la tarjeta anterior. */
export function mostrarRevisar({ foto, datos, sinTexto }: DatosRevisar): void {
  const imagen = obtener<HTMLImageElement>('foto-revisar');
  imagen.src = foto;
  imagen.classList.remove('ampliada');
  obtener('sin-texto').hidden = !sinTexto;
  obtener('error-validacion').hidden = true;

  obtener<HTMLInputElement>('nombre').value = datos?.nombre ?? '';
  obtener<HTMLInputElement>('apellido').value = datos?.apellido ?? '';
  obtener<HTMLInputElement>('empresa').value = datos?.empresa ?? '';
  obtener<HTMLInputElement>('cargo').value = datos?.cargo ?? '';
  obtener<HTMLInputElement>('sitio-web').value = datos?.sitioWeb ?? '';
  obtener<HTMLTextAreaElement>('direccion').value = datos?.direccion ?? '';
  obtener<HTMLInputElement>('donde-lo-conoci').value = '';
  obtener<HTMLTextAreaElement>('notas').value = '';

  // Sin datos se deja una fila vacía, lista para escribir.
  obtener('telefonos').replaceChildren();
  const telefonos = datos?.telefonos ?? [];
  (telefonos.length ? telefonos : [{ tipo: 'movil' as const, numero: '' }]).forEach(agregarTelefono);
  obtener('correos').replaceChildren();
  const correos = datos?.correos ?? [];
  (correos.length ? correos : ['']).forEach(agregarCorreo);

  const sinAsignar = datos?.sinAsignar ?? [];
  obtener('seccion-sin-asignar').hidden = sinAsignar.length === 0;
  obtener('sin-asignar').replaceChildren(
    ...sinAsignar.map((texto) => {
      const item = document.createElement('li');
      item.textContent = texto;
      return item;
    }),
  );
}

/** Lo que el usuario dejó en el formulario. Las filas vacías se ignoran; el texto sin asignar no se guarda. */
export function leerFormulario(): Contacto {
  const valor = (id: string) => obtener<HTMLInputElement | HTMLTextAreaElement>(id).value.trim();
  const telefonos = [...obtener('telefonos').querySelectorAll('.fila')].flatMap((fila): Telefono[] => {
    const numero = fila.querySelector('input')?.value.trim() ?? '';
    const tipo = (fila.querySelector('select')?.value ?? 'otro') as TipoTelefono;
    return numero ? [{ tipo, numero }] : [];
  });
  const correos = [...obtener('correos').querySelectorAll('input')].map((e) => e.value.trim()).filter(Boolean);
  return {
    nombre: valor('nombre'),
    apellido: valor('apellido'),
    empresa: valor('empresa'),
    cargo: valor('cargo'),
    telefonos,
    correos,
    sitioWeb: valor('sitio-web'),
    direccion: valor('direccion'),
    dondeLoConoci: valor('donde-lo-conoci'),
    notas: valor('notas'),
    foto: null, // la foto se agrega aparte, ya codificada, al crear el vCard
    sinAsignar: [],
  };
}

/** Avisa que falta el nombre o la empresa y lleva el cursor al campo (H3.4). */
export function avisarFaltaNombre(): void {
  obtener('error-validacion').hidden = false;
  obtener('nombre').focus();
}

/** Borra de la pantalla la foto y los datos del contacto terminado (RF-09). */
export function limpiarRevisar(): void {
  mostrarRevisar({ foto: '', datos: null, sinTexto: false });
  obtener('foto-revisar').removeAttribute('src');
}
