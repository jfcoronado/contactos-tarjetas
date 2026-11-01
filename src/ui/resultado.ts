// Pantalla de resultado PROVISIONAL (T013): muestra lo que se leyó para poder probar el OCR en el iPhone.
// En T014 se reemplaza por la pantalla "Revisar" con campos editables.
import type { LineaOcr } from '../contacto';
import type { Separado } from '../separador';

export interface DatosResultado {
  foto: string;
  lineas: LineaOcr[];
  /** null cuando no se encontró texto (H2.4). */
  contacto: Separado | null;
}

const ETIQUETAS_TELEFONO = { movil: 'Móvil', trabajo: 'Trabajo', fax: 'Fax', otro: 'Teléfono' } as const;

function elemento<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  el.textContent = texto; // siempre textContent: el texto viene del OCR y no debe interpretarse como HTML
  return el;
}

function obtener<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
}

export function mostrarResultado({ foto, lineas, contacto }: DatosResultado): void {
  obtener<HTMLImageElement>('foto-resultado').src = foto;
  obtener('sin-texto').hidden = contacto !== null;
  obtener('datos').hidden = contacto === null;

  const campos = obtener('campos');
  campos.replaceChildren();
  if (contacto) {
    const filas: [string, string][] = [
      ['Nombre', contacto.nombre],
      ['Apellido', contacto.apellido],
      ['Empresa', contacto.empresa],
      ['Cargo', contacto.cargo],
      ...contacto.telefonos.map((t): [string, string] => [ETIQUETAS_TELEFONO[t.tipo], t.numero]),
      ...contacto.correos.map((c): [string, string] => ['Correo', c]),
      ['Sitio web', contacto.sitioWeb],
      ['Dirección', contacto.direccion],
    ];
    for (const [etiqueta, valor] of filas) {
      if (!valor) continue;
      campos.append(elemento('dt', etiqueta), elemento('dd', valor));
    }
  }

  const sinAsignar = contacto?.sinAsignar ?? [];
  obtener('detalle-sin-asignar').hidden = sinAsignar.length === 0;
  obtener('sin-asignar').replaceChildren(...sinAsignar.map((t) => elemento('li', t)));
  obtener('lineas').replaceChildren(...lineas.map((l) => elemento('li', `${l.texto}  (altura ${Math.round(l.altura)})`)));
}
