export type TipoTelefono = 'movil' | 'trabajo' | 'fax' | 'otro';

export interface Telefono {
  tipo: TipoTelefono;
  numero: string;
}

export interface Contacto {
  nombre: string;
  apellido: string;
  empresa: string;
  cargo: string;
  telefonos: Telefono[];
  correos: string[];
  sitioWeb: string;
  direccion: string;
  dondeLoConoci: string;
  notas: string;
  foto: Blob | null; // foto de la tarjeta, reducida, para el contacto
  sinAsignar: string[]; // líneas que el separador no pudo clasificar
}

/** Lo que se obtiene al leer una tarjeta; el resto del contacto lo agrega el usuario o la app. */
export type DatosTarjeta = Pick<
  Contacto,
  'nombre' | 'apellido' | 'empresa' | 'cargo' | 'telefonos' | 'correos' | 'sitioWeb' | 'direccion' | 'sinAsignar'
>;

/** Una línea de texto que devolvió el OCR, con su altura aproximada en píxeles (el nombre suele ser lo más grande). */
export interface LineaOcr {
  texto: string;
  altura: number;
}
