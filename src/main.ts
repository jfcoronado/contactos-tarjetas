import './estilos.css';
import { escucharCaptura } from './captura';
import { hayTexto, leerTexto, prepararOcr, type Progreso } from './ocr';
import { prepararImagen } from './preprocesado';
import { separar } from './separador';
import { mostrarResultado } from './ui/resultado';

type Pantalla = 'inicio' | 'leyendo' | 'resultado';

const $ = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
};

function mostrar(pantalla: Pantalla): void {
  for (const p of ['inicio', 'leyendo', 'resultado'] as const) $(p).hidden = p !== pantalla;
  window.scrollTo(0, 0);
}

const estado = $('estado');
const progreso = $<HTMLProgressElement>('progreso');
const fotoLeyendo = $<HTMLImageElement>('foto-leyendo');

/** URL temporal de la foto en pantalla; se libera al cambiar de foto (RF-09: no guardar fotos). */
let urlFoto: string | null = null;
/** Cada foto tiene un número; si el usuario toca "Repetir", los resultados de la anterior se ignoran. */
let trabajoActual = 0;

function ponerFoto(archivo: File): string {
  if (urlFoto) URL.revokeObjectURL(urlFoto);
  urlFoto = URL.createObjectURL(archivo);
  return urlFoto;
}

function avanzar(p: Progreso): void {
  estado.textContent = p.etapa === 'preparando' ? 'Preparando el lector… (solo la primera vez)' : 'Leyendo la tarjeta…';
  if (p.etapa === 'leyendo') progreso.value = p.fraccion;
  else progreso.removeAttribute('value'); // barra indeterminada mientras se prepara
}

async function procesar(archivo: File): Promise<void> {
  const trabajo = ++trabajoActual;
  fotoLeyendo.src = ponerFoto(archivo);
  estado.textContent = 'Leyendo la tarjeta…';
  progreso.value = 0;
  mostrar('leyendo');

  try {
    const imagen = await prepararImagen(archivo);
    if (trabajo !== trabajoActual) return;
    const lineas = await leerTexto(imagen.paraOcr, (p) => trabajo === trabajoActual && avanzar(p));
    if (trabajo !== trabajoActual) return;
    mostrarResultado({ foto: urlFoto ?? '', lineas, contacto: hayTexto(lineas) ? separar(lineas) : null });
    mostrar('resultado');
  } catch (error) {
    if (trabajo !== trabajoActual) return;
    console.error(error);
    estado.textContent = 'No se pudo leer la foto. Toca "Repetir" para intentarlo otra vez.';
    progreso.value = 0;
  }
}

const avisoCamara = $('aviso-camara');
const eventos = {
  alElegir: (archivo: File) => {
    avisoCamara.hidden = true;
    void procesar(archivo);
  },
  // Se empieza a preparar el lector mientras el usuario toma la foto.
  alAbrir: () => void prepararOcr().catch(() => undefined),
};

// En Inicio, si la cámara se cierra sin foto puede ser que el permiso esté negado: se explica cómo activarlo.
escucharCaptura($<HTMLInputElement>('camara'), { ...eventos, alCancelar: () => (avisoCamara.hidden = false) });
for (const id of ['galeria', 'repetir', 'otra', 'otra-galeria']) escucharCaptura($<HTMLInputElement>(id), eventos);
