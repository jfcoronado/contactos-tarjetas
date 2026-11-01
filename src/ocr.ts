// Lectura del texto con Tesseract.js (T012), dentro del teléfono (Constitución I).
// El worker, el núcleo WASM y los idiomas se sirven desde /tesseract/ (ver scripts/copiar-tesseract.mjs).
import type { Worker } from 'tesseract.js';
import type { LineaOcr } from './contacto';

export interface Progreso {
  /** "preparando": se descarga o inicia el lector (solo la primera vez); "leyendo": se reconoce el texto. */
  etapa: 'preparando' | 'leyendo';
  /** De 0 a 1. */
  fraccion: number;
}

/** Lo mínimo del resultado de Tesseract que se necesita (bloques → párrafos → líneas). */
export interface PaginaOcr {
  blocks:
    | {
        paragraphs: {
          lines: { text: string; bbox: { y0: number; y1: number }; rowAttributes?: { row_height?: number } }[];
        }[];
      }[]
    | null;
}

/** Convierte el resultado de Tesseract en líneas con su altura (la altura ayuda a encontrar el nombre). */
export function lineasDePagina(pagina: PaginaOcr): LineaOcr[] {
  return (pagina.blocks ?? [])
    .flatMap((b) => b.paragraphs)
    .flatMap((p) => p.lines)
    .map((l) => ({
      texto: l.text.replace(/\s+/g, ' ').trim(),
      altura: l.rowAttributes?.row_height || l.bbox.y1 - l.bbox.y0,
    }))
    .filter((l) => l.texto.length > 0);
}

/** ¿Hay algo que parezca texto? (al menos una línea con dos letras o números). */
export function hayTexto(lineas: LineaOcr[]): boolean {
  return lineas.some((l) => (l.texto.match(/[\p{L}\p{N}]/gu) ?? []).length >= 2);
}

const ruta = (p: string) => new URL(`/tesseract/${p}`, location.href).href;

let trabajador: Promise<Worker> | null = null;
let avisar: ((p: Progreso) => void) | null = null;

/**
 * Inicia el lector una sola vez. Se puede llamar antes de tener la foto para ganar tiempo.
 * Tesseract se carga con import dinámico para no pesar en la primera carga de la app (RNF-02).
 */
export function prepararOcr(): Promise<Worker> {
  trabajador ??= (async () => {
    const { createWorker, OEM } = await import('tesseract.js');
    return createWorker(['spa', 'eng'], OEM.LSTM_ONLY, {
      workerPath: ruta('worker.min.js'),
      corePath: ruta('core/'),
      langPath: ruta('lang'),
      gzip: true,
      logger: (m) => {
        const etapa = m.status === 'recognizing text' ? 'leyendo' : 'preparando';
        avisar?.({ etapa, fraccion: m.progress ?? 0 });
      },
    });
  })().catch((error: unknown) => {
    trabajador = null; // para poder reintentar
    throw error;
  });
  return trabajador;
}

export async function leerTexto(imagen: HTMLCanvasElement, alAvanzar: (p: Progreso) => void): Promise<LineaOcr[]> {
  avisar = alAvanzar;
  try {
    const worker = await prepararOcr();
    const { data } = await worker.recognize(imagen, {}, { blocks: true, text: false });
    return lineasDePagina(data as unknown as PaginaOcr);
  } finally {
    if (avisar === alAvanzar) avisar = null;
  }
}
