// Clave de acceso a la API de Anthropic (T024). Se guarda solo en este teléfono (Constitución I, RF-14).
// El almacenamiento puede fallar, por ejemplo en navegación privada: entonces se comporta como si no hubiera clave.

const LLAVE = 'contactos-clave-api';

export function leerClave(): string {
  try {
    return localStorage.getItem(LLAVE) ?? '';
  } catch {
    return '';
  }
}

/** Quita lo que suele colarse al pegar (espacios y saltos de línea). Devuelve false si está vacía o no se pudo guardar. */
export function guardarClave(clave: string): boolean {
  const limpia = clave.trim();
  if (!limpia) return false;
  try {
    localStorage.setItem(LLAVE, limpia);
    return true;
  } catch {
    return false;
  }
}

export function borrarClave(): void {
  try {
    localStorage.removeItem(LLAVE);
  } catch {
    // Sin almacenamiento disponible, no hay nada guardado que borrar.
  }
}
