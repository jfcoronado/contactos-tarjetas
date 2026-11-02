// Preprocesado de la foto (T011, T025): orientación y tamaño. Crea un JPEG para enviar a leer
// y una versión más pequeña para la foto del contacto (RF-12).
// Al redibujar la foto se pierden sus metadatos, como la ubicación: no salen del teléfono (Constitución I).

/** Lado más largo de la imagen que se envía a leer: el tamaño usado en la prueba T022. */
export const LADO_MAXIMO_LECTURA = 1568;
export const CALIDAD_LECTURA = 0.85;
/** Ancho de la foto del contacto: con calidad 0.7 el .vcf queda en unas decenas de KB. */
export const ANCHO_FOTO = 600;
export const CALIDAD_FOTO = 0.7;

/** Medidas escaladas para que el lado más largo no pase de `maximo`; nunca agranda. */
export function medidas(ancho: number, alto: number, maximo: number): { ancho: number; alto: number } {
  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}

export interface ImagenPreparada {
  /** JPEG en base64, listo para enviar a leer. */
  paraLeer: string;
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
    const paraLeer = dibujar(imagen, LADO_MAXIMO_LECTURA).toDataURL('image/jpeg', CALIDAD_LECTURA).split(',')[1];
    if (!paraLeer) throw new Error('No se pudo crear la foto.');
    const ancho = 'naturalWidth' in imagen ? imagen.naturalWidth : imagen.width;
    const alto = 'naturalHeight' in imagen ? imagen.naturalHeight : imagen.height;
    // La foto del contacto se limita por ancho (600 px), sin pasar de ese tamaño en el lado largo.
    const foto = await aJpeg(dibujar(imagen, Math.max(ANCHO_FOTO, Math.round((ANCHO_FOTO * Math.max(ancho, alto)) / ancho))));
    return { paraLeer, foto };
  } finally {
    if ('close' in imagen) imagen.close();
  }
}
