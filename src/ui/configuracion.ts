// Pantalla Configuración (T024): poner, cambiar o borrar la clave (H7). La clave guardada nunca se muestra.
import { borrarClave, guardarClave, leerClave } from '../clave';

function obtener<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
}

export interface EventosConfiguracion {
  alVolver: () => void;
  /** Se guardó una clave: si había una foto esperando, se puede leer. */
  alGuardar: () => void;
  /** El usuario prefiere no poner la clave y escribir los datos de la foto elegida (H7.1). */
  alLlenarAMano: () => void;
}

/**
 * Conecta los botones y devuelve la función que actualiza la pantalla antes de mostrarla.
 * Con `faltaClave`, explica que hace falta para leer la foto recién elegida (H7.1).
 */
export function iniciarConfiguracion({ alVolver, alGuardar, alLlenarAMano }: EventosConfiguracion): (faltaClave: boolean) => void {
  const entrada = obtener<HTMLInputElement>('clave');
  const estado = obtener('estado-clave');
  const borrar = obtener<HTMLButtonElement>('borrar-clave');
  const avisoFalta = obtener('aviso-falta-clave');
  const llenar = obtener<HTMLButtonElement>('llenar-sin-clave');

  const actualizar = (mensaje?: string) => {
    const hayClave = leerClave() !== '';
    estado.textContent = mensaje ?? (hayClave ? 'Ya hay una clave guardada en este teléfono.' : 'Todavía no hay una clave guardada.');
    borrar.hidden = !hayClave;
    entrada.placeholder = hayClave ? 'Pega una clave nueva para cambiarla' : 'Pega aquí tu clave';
  };

  obtener('guardar-clave').addEventListener('click', () => {
    if (!entrada.value.trim()) {
      actualizar('Pega tu clave antes de guardar.');
      return;
    }
    const guardada = guardarClave(entrada.value);
    entrada.value = '';
    actualizar(guardada ? 'Clave guardada en este teléfono.' : 'No se pudo guardar la clave. Revisa que Safari no esté en navegación privada.');
    if (guardada) {
      avisoFalta.hidden = true;
      llenar.hidden = true;
      alGuardar();
    }
  });

  borrar.addEventListener('click', () => {
    borrarClave();
    actualizar('Clave borrada de este teléfono.');
  });

  llenar.addEventListener('click', () => {
    entrada.value = '';
    alLlenarAMano();
  });

  obtener('volver-configuracion').addEventListener('click', () => {
    entrada.value = '';
    alVolver();
  });

  return (faltaClave) => {
    avisoFalta.hidden = !faltaClave;
    llenar.hidden = !faltaClave;
    actualizar();
  };
}
