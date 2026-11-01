// Preprocesado de la foto (T011): orientación, tamaño y escala de grises para el OCR,
// y una versión pequeña en JPEG para la foto del contacto (RF-12).

/** Lado más largo de la imagen que se manda al OCR: suficiente para leer letra chica sin gastar memoria. */
export const LADO_MAXIMO_OCR = 2000;
/** Ancho de la foto del contacto: con calidad 0.7 el .vcf queda en unas decenas de KB. */
export const ANCHO_FOTO = 600;
export const CALIDAD_FOTO = 0.7;

/** Medidas escaladas para que el lado más largo no pase de `maximo`; nunca agranda. */
export function medidas(ancho: number, alto: number, maximo: number): { ancho: number; alto: number } {
  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}

/** Convierte píxeles RGBA a escala de grises (luminancia), en el mismo arreglo. */
export function aGrises(datos: Uint8ClampedArray): void {
  for (let i = 0; i < datos.length; i += 4) {
    const gris = Math.round(0.299 * (datos[i] ?? 0) + 0.587 * (datos[i + 1] ?? 0) + 0.114 * (datos[i + 2] ?? 0));
    datos[i] = gris;
    datos[i + 1] = gris;
    datos[i + 2] = gris;
  }
}

export interface ImagenPreparada {
  /** Imagen en grises y de tamaño moderado, lista para Tesseract. */
  paraOcr: HTMLCanvasElement;
  /** JPEG reducido para la foto del contacto. */
  foto: Blob;
}

/** Decodifica la foto respetando la orientación EXIF (Safari la aplica por defecto). */
async function decodificar(archivo: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(archivo, { imageOrientation: 'from-image' });
    } catch {
      // Algunos formatos no los decodifica createImageBitmap; se intenta con <img>.
    }
  }
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dibujar(imagen: ImageBitmap | HTMLImageElement, maximo: number): HTMLCanvasElement {
  const ancho = 'naturalWidth' in imagen ? imagen.naturalWidth : imagen.width;
  const alto = 'naturalHeight' in imagen ? imagen.naturalHeight : imagen.height;
  const m = medidas(ancho, alto, maximo);
  const lienzo = document.createElement('canvas');
  lienzo.width = m.ancho;
  lienzo.height = m.alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) throw new Error('El navegador no pudo preparar la imagen.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imagen, 0, 0, m.ancho, m.alto);
  return lienzo;
}

function aJpeg(lienzo: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error('No se pudo crear la foto.'))), 'image/jpeg', CALIDAD_FOTO),
  );
}

export async function prepararImagen(archivo: Blob): Promise<ImagenPreparada> {
  const imagen = await decodificar(archivo);
  try {
    const paraOcr = dibujar(imagen, LADO_MAXIMO_OCR);
    const ctx = paraOcr.getContext('2d');
    if (ctx) {
      const pixeles = ctx.getImageData(0, 0, paraOcr.width, paraOcr.height);
      aGrises(pixeles.data);
      ctx.putImageData(pixeles, 0, 0);
    }
    const ancho = 'naturalWidth' in imagen ? imagen.naturalWidth : imagen.width;
    const alto = 'naturalHeight' in imagen ? imagen.naturalHeight : imagen.height;
    // La foto del contacto se limita por ancho (600 px), sin pasar de ese tamaño en el lado largo.
    const foto = await aJpeg(dibujar(imagen, Math.max(ANCHO_FOTO, Math.round((ANCHO_FOTO * Math.max(ancho, alto)) / ancho))));
    return { paraOcr, foto };
  } finally {
    if ('close' in imagen) imagen.close();
  }
}
