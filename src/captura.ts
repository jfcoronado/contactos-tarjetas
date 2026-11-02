// Captura de la foto (H1): se usan <input type="file">, que en iOS abren la cámara trasera
// (con capture="environment") o la galería, sin pedir permisos extra a la página.

export interface EventosCaptura {
  alElegir: (archivo: File) => void;
  /** El usuario cerró la cámara o la galería sin elegir nada (o iOS no la dejó abrir). */
  alCancelar?: () => void;
  /** Se tocó el botón: sirve para empezar a preparar el lector mientras se toma la foto. */
  alAbrir?: () => void;
}

export function esImagen(archivo: File): boolean {
  return archivo.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(archivo.name);
}

export function escucharCaptura(input: HTMLInputElement, eventos: EventosCaptura): void {
  input.addEventListener('click', () => eventos.alAbrir?.());
  input.addEventListener('change', () => {
    const archivo = input.files?.[0];
    // Se vacía para poder elegir la misma foto otra vez con "Repetir".
    input.value = '';
    if (archivo && esImagen(archivo)) eventos.alElegir(archivo);
    else eventos.alCancelar?.();
  });
  input.addEventListener('cancel', () => eventos.alCancelar?.());
}
