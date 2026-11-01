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
