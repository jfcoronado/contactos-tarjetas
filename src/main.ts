import './estilos.css';
import { escucharCaptura } from './captura';
import { leerClave } from './clave';
import { FalloLectura, hayDatos, leerTarjeta, prepararLector } from './lector';
import { prepararImagen } from './preprocesado';
import { iniciarConfiguracion } from './ui/configuracion';
import { mostrarResultado } from './ui/resultado';

type Pantalla = 'inicio' | 'configuracion' | 'leyendo' | 'resultado';

const $ = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
};

function mostrar(pantalla: Pantalla): void {
  for (const p of ['inicio', 'configuracion', 'leyendo', 'resultado'] as const) $(p).hidden = p !== pantalla;
  window.scrollTo(0, 0);
}

const estado = $('estado');
const progreso = $<HTMLProgressElement>('progreso');
const fotoLeyendo = $<HTMLImageElement>('foto-leyendo');
const reintentar = $<HTMLButtonElement>('reintentar');
const irConfiguracion = $<HTMLButtonElement>('ir-configuracion');

/** URL temporal de la foto en pantalla; se libera al cambiar de foto (RF-09: no guardar fotos). */
let urlFoto: string | null = null;
/** Cada foto tiene un número; si el usuario toca "Repetir", los resultados de la anterior se ignoran. */
let trabajoActual = 0;
/** La foto actual: se conserva para reintentar sin tomarla otra vez (H2.6). */
let archivoActual: File | null = null;
/** Al guardar la clave, se lee la foto que estaba esperando (H7.1). */
let esperandoClave = false;

function ponerFoto(archivo: File): string {
  if (urlFoto) URL.revokeObjectURL(urlFoto);
  urlFoto = URL.createObjectURL(archivo);
  return urlFoto;
}

async function procesar(archivo: File): Promise<void> {
  const trabajo = ++trabajoActual;
  archivoActual = archivo;
  const clave = leerClave();
  if (!clave) {
    esperandoClave = true;
    actualizarConfiguracion(true);
    mostrar('configuracion');
    return;
  }

  fotoLeyendo.src = ponerFoto(archivo);
  estado.textContent = 'Leyendo la tarjeta…';
  progreso.hidden = false;
  progreso.removeAttribute('value'); // barra indeterminada: la API no informa avance (H2.2)
  reintentar.hidden = true;
  irConfiguracion.hidden = true;
  mostrar('leyendo');

  try {
    const imagen = await prepararImagen(archivo);
    if (trabajo !== trabajoActual) return;
    const datos = await leerTarjeta(imagen.paraLeer, clave);
    if (trabajo !== trabajoActual) return;
    mostrarResultado({ foto: urlFoto ?? '', contacto: hayDatos(datos) ? datos : null });
    mostrar('resultado');
  } catch (error) {
    if (trabajo !== trabajoActual) return;
    console.error(error instanceof FalloLectura ? `Lectura fallida: ${error.motivo}` : error);
    estado.textContent = error instanceof FalloLectura ? error.message : 'No se pudo preparar la foto. Toma otra.';
    progreso.hidden = true;
    reintentar.hidden = false;
    irConfiguracion.hidden = !(error instanceof FalloLectura && error.motivo === 'clave-invalida');
  }
}

const actualizarConfiguracion = iniciarConfiguracion({
  alVolver: () => {
    esperandoClave = false;
    mostrar('inicio');
  },
  alGuardar: () => {
    if (esperandoClave && archivoActual) {
      esperandoClave = false;
      void procesar(archivoActual);
    }
  },
});

const avisoCamara = $('aviso-camara');
const eventos = {
  alElegir: (archivo: File) => {
    avisoCamara.hidden = true;
    void procesar(archivo);
  },
  // Se empieza a descargar el lector mientras el usuario toma la foto.
  alAbrir: () => prepararLector(),
};

// En Inicio, si la cámara se cierra sin foto puede ser que el permiso esté negado: se explica cómo activarlo.
escucharCaptura($<HTMLInputElement>('camara'), { ...eventos, alCancelar: () => (avisoCamara.hidden = false) });
for (const id of ['galeria', 'repetir', 'otra', 'otra-galeria']) escucharCaptura($<HTMLInputElement>(id), eventos);

reintentar.addEventListener('click', () => {
  if (archivoActual) void procesar(archivoActual);
});

irConfiguracion.addEventListener('click', () => {
  esperandoClave = true;
  actualizarConfiguracion(false);
  mostrar('configuracion');
});

$('abrir-configuracion').addEventListener('click', () => {
  esperandoClave = false;
  actualizarConfiguracion(false);
  mostrar('configuracion');
});
