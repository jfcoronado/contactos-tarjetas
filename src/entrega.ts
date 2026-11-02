// Entrega del contacto a iOS (T016). La prueba T001 eligió un enlace blob con `download`:
// iOS abre la vista previa con "Crear contacto nuevo", sin que el archivo salga del teléfono.
// Compartir queda como respaldo, por ejemplo para enviarlo por AirDrop o WhatsApp.
import type { Contacto } from './contacto';

/** Nombre del archivo sin caracteres que iOS no admite; si no queda nada, "contacto.vcf". */
export function nombreArchivo(c: Pick<Contacto, 'nombre' | 'apellido' | 'empresa'>): string {
  const base = [c.nombre, c.apellido].map((t) => t.trim()).filter(Boolean).join(' ') || c.empresa.trim();
  const limpio = base
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 60)
    .trim();
  return `${limpio || 'contacto'}.vcf`;
}

export function crearArchivo(vcf: string, nombre: string): File {
  return new File([vcf], nombre, { type: 'text/vcard' });
}

/** Activa la descarga con un enlace temporal. Debe llamarse durante el toque del usuario. */
export function descargar(url: string, nombre: string): void {
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
}

export function puedeCompartir(archivo: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] });
}

/** Abre la hoja de compartir. Si el usuario la cierra sin elegir nada, no es un error. */
export async function compartir(archivo: File): Promise<void> {
  try {
    await navigator.share({ files: [archivo], title: 'Contacto' });
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
  }
}
