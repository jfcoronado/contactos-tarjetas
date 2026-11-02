import './estilos.css';
import { escucharCaptura } from './captura';
import { leerClave } from './clave';
import { tieneNombreOEmpresa } from './contacto';
import { compartir, crearArchivo, descargar, nombreArchivo, puedeCompartir } from './entrega';
import { iniciarAyudaInstalacion } from './instalacion';
import { FalloLectura, hayDatos, leerTarjeta, prepararLector } from './lector';
import { prepararImagen } from './preprocesado';
import { iniciarConfiguracion } from './ui/configuracion';
import { avisarFaltaNombre, iniciarRevisar, leerFormulario, limpiarRevisar, mostrarRevisar } from './ui/revisar';
import { blobABase64, generarVCard } from './vcard';

type Pantalla = 'inicio' | 'configuracion' | 'leyendo' | 'revisar' | 'listo';

const $ = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Falta el elemento #${id}`);
  return el as T;
};

function mostrar(pantalla: Pantalla): void {
  for (const p of ['inicio', 'configuracion', 'leyendo', 'revisar', 'listo'] as const) $(p).hidden = p !== pantalla;
  window.scrollTo(0, 0);
}

const estado = $('estado');
const progreso = $<HTMLProgressElement>('progreso');
const fotoLeyendo = $<HTMLImageElement>('foto-leyendo');
const reintentar = $<HTMLButtonElement>('reintentar');
const irConfiguracion = $<HTMLButtonElement>('ir-configuracion');
const llenarAMano = $<HTMLButtonElement>('llenar-a-mano');

/** URL temporal de la foto en pantalla; se libera al cambiar de foto (RF-09: no guardar fotos). */
let urlFoto: string | null = null;
/** Cada foto tiene un número; si el usuario toca "Repetir", los resultados de la anterior se ignoran. */
let trabajoActual = 0;
/** La foto actual: se conserva para reintentar sin tomarla otra vez (H2.6). */
let archivoActual: File | null = null;
/** Al guardar la clave, se lee la foto que estaba esperando (H7.1). */
let esperandoClave = false;
/** La foto reducida para el contacto (RF-12), en base64. Si no se pudo preparar, el contacto se crea sin foto. */
let fotoContacto: string | undefined;
let fotoEnCamino: Promise<void> | null = null;
/** El último .vcf creado y su URL temporal, para abrirlo otra vez o compartirlo. */
let entregable: { archivo: File; url: string } | null = null;

function ponerFoto(archivo: File): string {
  if (urlFoto) URL.revokeObjectURL(urlFoto);
  urlFoto = URL.createObjectURL(archivo);
  return urlFoto;
}

/** Prepara la foto del contacto una sola vez; se guarda aparte para que crear el vCard no tenga que esperar. */
function prepararFotoContacto(archivo: File, foto: Promise<Blob>): void {
  fotoContacto = undefined;
  fotoEnCamino = foto
    .then(blobABase64)
    .then((base64) => {
      if (archivoActual === archivo) fotoContacto = base64;
    })
    .catch((error: unknown) => console.error(error))
    .finally(() => {
      if (archivoActual === archivo) fotoEnCamino = null;
    });
}

function soltarEntregable(): void {
  if (entregable) URL.revokeObjectURL(entregable.url);
  entregable = null;
  $('abrir-contacto').removeAttribute('href');
  $('abrir-contacto').removeAttribute('download');
}

/** Olvida la foto y los datos del contacto terminado; nada de esto se guardó en el teléfono (RF-09). */
function limpiar(): void {
  trabajoActual++;
  archivoActual = null;
  fotoContacto = undefined;
  fotoEnCamino = null;
  esperandoClave = false;
  soltarEntregable();
  limpiarRevisar();
  if (urlFoto) URL.revokeObjectURL(urlFoto);
  urlFoto = null;
  fotoLeyendo.removeAttribute('src');
  $('estado-listo').textContent = '';
}

async function procesar(archivo: File): Promise<void> {
  const trabajo = ++trabajoActual;
  archivoActual = archivo;
  const clave = leerClave();
  if (!clave) {
    esperandoClave = true;
    actualizarConfiguracion(true);
    mostrar('configuracion');
    return;
  }

  fotoLeyendo.src = ponerFoto(archivo);
  estado.textContent = 'Leyendo la tarjeta…';
  progreso.hidden = false;
  progreso.removeAttribute('value'); // barra indeterminada: la API no informa avance (H2.2)
  reintentar.hidden = true;
  irConfiguracion.hidden = true;
  llenarAMano.hidden = true;
  mostrar('leyendo');

  try {
    const imagen = await prepararImagen(archivo);
    if (trabajo !== trabajoActual) return;
    prepararFotoContacto(archivo, Promise.resolve(imagen.foto));
    const datos = await leerTarjeta(imagen.paraLeer, clave);
    if (trabajo !== trabajoActual) return;
    const conDatos = hayDatos(datos);
    mostrarRevisar({ foto: urlFoto ?? '', datos: conDatos ? datos : null, sinTexto: !conDatos });
    mostrar('revisar');
  } catch (error) {
    if (trabajo !== trabajoActual) return;
    console.error(error instanceof FalloLectura ? `Lectura fallida: ${error.motivo}` : error);
    estado.textContent = error instanceof FalloLectura ? error.message : 'No se pudo preparar la foto. Toma otra.';
    progreso.hidden = true;
    reintentar.hidden = false;
    llenarAMano.hidden = false;
    irConfiguracion.hidden = !(error instanceof FalloLectura && error.motivo === 'clave-invalida');
  }
}

/** Abre el formulario vacío con la foto actual, sin leerla (H2.6, H7.1). */
function abrirFormularioVacio(): void {
  if (!archivoActual) return;
  trabajoActual++; // por si había una lectura en curso: su resultado ya no interesa
  esperandoClave = false;
  // Si la foto no llegó a prepararse (por ejemplo, porque falta la clave), se prepara ahora.
  if (fotoContacto === undefined && !fotoEnCamino) {
    prepararFotoContacto(archivoActual, prepararImagen(archivoActual).then((imagen) => imagen.foto));
  }
  mostrarRevisar({ foto: ponerFoto(archivoActual), datos: null, sinTexto: false });
  mostrar('revisar');
}

const actualizarConfiguracion = iniciarConfiguracion({
  alVolver: () => {
    esperandoClave = false;
    mostrar('inicio');
  },
  alGuardar: () => {
    if (esperandoClave && archivoActual) {
      esperandoClave = false;
      void procesar(archivoActual);
    }
  },
  alLlenarAMano: abrirFormularioVacio,
});

iniciarRevisar();

const avisoCamara = $('aviso-camara');
const eventos = {
  alElegir: (archivo: File) => {
    avisoCamara.hidden = true;
    limpiar(); // una foto nueva empieza desde cero
    void procesar(archivo);
  },
  // Se empieza a descargar el lector mientras el usuario toma la foto.
  alAbrir: () => prepararLector(),
};

// En Inicio, si la cámara se cierra sin foto puede ser que el permiso esté negado: se explica cómo activarlo.
escucharCaptura($<HTMLInputElement>('camara'), { ...eventos, alCancelar: () => (avisoCamara.hidden = false) });
for (const id of ['galeria', 'repetir', 'otra', 'otra-galeria', 'siguiente', 'siguiente-galeria']) escucharCaptura($<HTMLInputElement>(id), eventos);

reintentar.addEventListener('click', () => {
  if (archivoActual) void procesar(archivoActual);
});

llenarAMano.addEventListener('click', abrirFormularioVacio);

irConfiguracion.addEventListener('click', () => {
  esperandoClave = true;
  actualizarConfiguracion(false);
  mostrar('configuracion');
});

$('abrir-configuracion').addEventListener('click', () => {
  esperandoClave = false;
  actualizarConfiguracion(false);
  mostrar('configuracion');
});

async function guardarContacto(): Promise<void> {
  const contacto = leerFormulario();
  if (!tieneNombreOEmpresa(contacto)) {
    avisarFaltaNombre();
    return;
  }
  $('error-validacion').hidden = true;
  // Casi siempre ya está lista. Sin esta espera, llenar a mano muy rápido dejaría el contacto sin foto.
  if (fotoEnCamino) await fotoEnCamino;

  soltarEntregable();
  const nombre = nombreArchivo(contacto);
  const archivo = crearArchivo(generarVCard(contacto, { fecha: new Date(), fotoBase64: fotoContacto }), nombre);
  const url = URL.createObjectURL(archivo);
  entregable = { archivo, url };

  const abrir = $<HTMLAnchorElement>('abrir-contacto');
  abrir.href = url;
  abrir.download = nombre;
  $('compartir-contacto').hidden = !puedeCompartir(archivo);
  $('estado-listo').textContent = '';
  mostrar('listo');
  descargar(url, nombre);
}

$('guardar-contacto').addEventListener('click', () => void guardarContacto());
$('volver-editar').addEventListener('click', () => mostrar('revisar'));
$('terminar').addEventListener('click', () => {
  limpiar();
  mostrar('inicio');
});
$('compartir-contacto').addEventListener('click', () => {
  if (!entregable) return;
  compartir(entregable.archivo).catch((error: unknown) => {
    console.error(error);
    $('estado-listo').textContent = 'No se pudo compartir. Usa "Abrir contacto otra vez".';
  });
});

iniciarAyudaInstalacion($('ayuda-instalar'), $('cerrar-ayuda'));
