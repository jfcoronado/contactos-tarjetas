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
  sinAsignar: string[]; // texto de la tarjeta que no encajó en ningún campo
}

/** Lo que se obtiene al leer una tarjeta; el resto del contacto lo agrega el usuario o la app. */
export type DatosTarjeta = Pick<
  Contacto,
  'nombre' | 'apellido' | 'empresa' | 'cargo' | 'telefonos' | 'correos' | 'sitioWeb' | 'direccion' | 'sinAsignar'
>;

/** Para guardar hace falta al menos el nombre o la empresa (H3.4). */
export function tieneNombreOEmpresa(c: Pick<Contacto, 'nombre' | 'empresa'>): boolean {
  return c.nombre.trim() !== '' || c.empresa.trim() !== '';
}
