// Ayuda para instalar la app (T019). Solo tiene sentido en iPhone o iPad y mientras no esté instalada:
// iOS no permite instalarla desde la página, hay que explicar los pasos (H5.3).

const LLAVE = 'contactos-ayuda-instalar-vista';

export interface Entorno {
  userAgent: string;
  plataforma: string;
  toques: number;
  /** navigator.standalone: iOS lo pone en true dentro de la app instalada. */
  standalone: boolean;
  /** El navegador dice que corre como app instalada (display-mode: standalone). */
  modoApp: boolean;
}

export function esIos({ userAgent, plataforma, toques }: Pick<Entorno, 'userAgent' | 'plataforma' | 'toques'>): boolean {
  // El iPad se presenta como Mac; se distingue porque tiene pantalla táctil.
  return /iPhone|iPad|iPod/.test(userAgent) || (plataforma === 'MacIntel' && toques > 1);
}

export function debeMostrarAyuda(entorno: Entorno, yaVista: boolean): boolean {
  return esIos(entorno) && !entorno.standalone && !entorno.modoApp && !yaVista;
}

function yaSeVio(): boolean {
  try {
    return localStorage.getItem(LLAVE) !== null;
  } catch {
    return false;
  }
}

/** Muestra la ayuda si corresponde y recuerda cuando el usuario la cierra. */
export function iniciarAyudaInstalacion(ayuda: HTMLElement, cerrar: HTMLElement): void {
  const entorno: Entorno = {
    userAgent: navigator.userAgent,
    plataforma: navigator.platform,
    toques: navigator.maxTouchPoints,
    standalone: (navigator as Navigator & { standalone?: boolean }).standalone === true,
    modoApp: window.matchMedia('(display-mode: standalone)').matches,
  };
  ayuda.hidden = !debeMostrarAyuda(entorno, yaSeVio());
  cerrar.addEventListener('click', () => {
    ayuda.hidden = true;
    try {
      localStorage.setItem(LLAVE, '1');
    } catch {
      // Sin almacenamiento, la ayuda vuelve a aparecer la próxima vez: no es grave.
    }
  });
}
