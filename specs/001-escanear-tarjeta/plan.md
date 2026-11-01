# Plan técnico: Crear un contacto desde una tarjeta

**Funcionalidad:** 001-escanear-tarjeta · **Spec:** [spec.md](./spec.md) · **Fecha:** 2026-10-31

> El plan dice **cómo** se construye lo que pide la spec. Aquí sí se eligen tecnologías.

## Resumen
Una aplicación web estática (PWA) que corre completa en Safari del iPhone. Toma la foto con la cámara, lee el texto con Tesseract.js dentro del navegador, separa los datos con reglas (expresiones regulares y heurísticas), muestra un formulario editable y genera un archivo `.vcf` que iOS abre como contacto nuevo.

## Contexto técnico
| Tema | Decisión | Por qué |
|---|---|---|
| Tipo de app | PWA (HTML + JavaScript) | No requiere cuenta de Apple Developer (Constitución II) |
| Lenguaje | TypeScript | Detecta errores antes de ejecutar; ayuda a quien empieza |
| Herramienta de build | Vite | Simple, rápida, con plugin PWA |
| Interfaz | HTML y CSS sin framework | Pocas pantallas; menos dependencias (Constitución V) |
| OCR | Tesseract.js v7 (solo LSTM, datos `best_int`), archivos copiados de `node_modules` a `public/tesseract/` al construir y servidos desde nuestro propio dominio | Corre en el teléfono (Constitución I) y funciona sin internet |
| Idiomas OCR | `spa` + `eng` | Decisión 1 de la spec: español e inglés |
| Teléfonos | Expresión regular propia (8–15 dígitos, con `+`, paréntesis, espacios y guiones) | Reconoce números de cualquier país (decisión 3) y los deja tal como están escritos, sin adivinar el país. Se descartó `libphonenumber-js` (T009): no hacía falta para detectar y pesa en la primera carga (RNF-02); se puede retomar si se quiere dar formato o validar |
| Modo sin internet | Fuera de la primera versión (decisión 4) | Más adelante: `vite-plugin-pwa`. Mientras tanto, Safari guarda en caché los archivos de idioma |
| Pruebas unitarias | Vitest | Para el separador de campos y el generador de vCard |
| Pruebas de punta a punta | Playwright con WebKit (motor de Safari) | Lo más parecido a Safari que corre en la computadora |
| Hosting | Cloudflare (Workers con archivos estáticos, `wrangler.jsonc`) conectado al repositorio de GitHub | Gratis, HTTPS (necesario para la cámara y la PWA). Es el flujo que ofrece hoy el panel de Cloudflare; sigue siendo solo hosting estático |

## Cumplimiento de la constitución
- **I. Privacidad:** no hay llamadas a servidores con datos; solo se descargan archivos estáticos propios. ✔
- **II. Sin costos:** Cloudflare Pages gratis, librerías de código abierto. ✔
- **III. Safari iOS:** las APIs usadas (input de cámara, Web Share) existen en iOS 17. ✔
- **IV. Revisión del usuario:** el formulario siempre aparece antes de guardar, e iOS pide confirmación. ✔
- **V. Simple:** sin framework de interfaz; tres pantallas. ✔
- **VI. SDD:** cada tarea apunta a un criterio de aceptación. ✔

## Diseño

### Pantallas
1. **Inicio:** botón "Escanear tarjeta", botón "Elegir de fotos", ayuda para instalar si no está instalada.
2. **Leyendo:** la foto y una barra de progreso.
3. **Revisar:** la foto arriba (se puede ampliar), los campos editables abajo, "Texto sin asignar", el campo opcional "Dónde lo conocí" y el botón "Guardar contacto".

### Flujo de datos
```
Cámara o galería ─► Imagen ─► Preprocesado (girar, escala de grises, reducir tamaño)
   ─► Tesseract.js (líneas de texto) ─► Separador de campos ─► Formulario editable
   ─► Generador vCard ─► Entrega a iOS ─► App Contactos
```

### Módulos
| Módulo | Responsabilidad |
|---|---|
| `captura` | `<input type="file" accept="image/*" capture="environment">` para cámara y galería |
| `preprocesado` | Corrige orientación, reduce a ~2000 px de ancho, convierte a escala de grises con `<canvas>` |
| `ocr` | Inicia el worker de Tesseract una sola vez, reporta progreso, devuelve líneas |
| `separador` | Convierte líneas en un objeto `Contacto` (ver modelo de datos) |
| `vcard` | Convierte un `Contacto` en texto vCard 3.0 con escape de caracteres |
| `entrega` | Comparte el `.vcf` con iOS (ver abajo) |
| `ui` | Pantallas y formulario |

### Modelo de datos
```ts
interface Contacto {
  nombre: string;
  apellido: string;
  empresa: string;
  cargo: string;
  telefonos: { tipo: 'movil' | 'trabajo' | 'fax' | 'otro'; numero: string }[];
  correos: string[];
  sitioWeb: string;
  direccion: string;
  dondeLoConoci: string;
  notas: string;
  foto: Blob | null; // foto de la tarjeta, reducida, para el contacto
  sinAsignar: string[]; // líneas que el separador no pudo clasificar
}
```

### Reglas del separador (primera versión)
1. **Correo:** expresión regular de correo. Muy confiable.
2. **Sitio web:** `www.` o `http`, o dominio que no sea parte de un correo.
3. **Teléfono:** una expresión regular busca secuencias de 8 a 15 dígitos (con `+`, paréntesis, espacios, puntos y guiones) y las deja tal como están escritas, sin adivinar el país. El tipo sale de las palabras antes del número (fax > móvil > trabajo; sin etiqueta, "otro"). El tipo sale de palabras cercanas en español o inglés ("Cel", "Móvil", "Mobile", "Tel", "Phone", "Of.", "Office", "Fax").
4. **Cargo:** líneas con palabras en español o inglés como Director, Gerente, CEO, Ingeniero, Manager, Engineer, Coordinador, Sales…
5. **Empresa:** líneas con S.A., S.A. de C.V., S.L., Inc., LLC, Ltd., Grupo…, o que coinciden con el dominio del correo.
6. **Nombre:** línea con 2 a 4 palabras capitalizadas, sin números, idealmente la de letra más grande (Tesseract da la altura de cada línea). Se quitan títulos (Ing., Lic., Dr.) y se separa nombre y apellido.
7. **Dirección:** líneas con números y palabras como Calle, Av., Col., C.P., Piso, Street, St., Ave., Suite, Floor, ZIP.
8. Lo demás va a `sinAsignar`.

Las reglas se prueban con un conjunto de tarjetas de ejemplo (texto ya leído) en pruebas unitarias, para medir el criterio H2.3.

### Entrega del contacto a iOS (punto de riesgo)
- **Opción A (preferida):** `navigator.share({ files: [archivo.vcf] })`. iOS abre la hoja de compartir y la vista de contacto.
- **Opción B (respaldo):** enlace de descarga del archivo `.vcf`; Safari muestra la vista previa con "Crear contacto nuevo".
- Safari se comporta distinto dentro de una PWA instalada que en el navegador normal, así que la **primera tarea técnica es un prototipo desechable** para probar ambas opciones en el iPhone de Jose en los dos modos.

#### Resultado del prototipo T001 (2026-10-31, iPhone de Jose, PWA agregada al inicio)
| Opción | Resultado |
|---|---|
| A · `navigator.share` con `.vcf` | Funciona, pero la hoja de compartir solo ofrece WhatsApp, AirDrop, Mail, Copiar y Guardar en Archivos. **No ofrece la app Contactos**: para crear el contacto hay que guardar en Archivos, abrir el archivo y tocar "Crear contacto nuevo". |
| B1 · enlace directo al `.vcf` | Muestra la vista previa con **"Crear contacto nuevo"**. |
| B2 · enlace blob con `download` | Igual que B1. |

**Decisión:** la opción **B** es la principal (menos pasos, abre directo la vista de contacto de iOS). A queda solo como respaldo, p. ej. para enviar la tarjeta por AirDrop o WhatsApp. Para B se usa el enlace blob (B2), que no requiere un archivo en el servidor y mantiene los datos en el teléfono (Constitución I).

**Confirmado después:** (1) B funciona igual en una pestaña normal de Safari, sin instalar; (2) el contacto creado conserva la foto, los acentos y la ñ, la coma de la empresa, la dirección con "Piso 4" y las notas en líneas separadas.

### Foto y notas en el contacto
- **Foto:** se reduce la imagen de la tarjeta a unos 600 px de ancho (sin recortar: la app no detecta los bordes de la tarjeta; se puede agregar después) en JPEG (calidad ~0.7), para que el `.vcf` pese menos de ~150 KB, y se incluye en el vCard como `PHOTO;ENCODING=b;TYPE=JPEG:` en base64. iOS la muestra como foto del contacto.
- **Notas:** el campo `NOTE` del vCard lleva "Escaneado el DD/MM/AAAA", luego "Dónde lo conocí: …" si se llenó, y luego lo que escriba el usuario.

### Modo sin internet (versión posterior)
- Fuera de la primera versión. Cuando se haga: service worker con `vite-plugin-pwa` que guarde la app, el worker y núcleo WASM de Tesseract y los archivos de idioma (unos 10–15 MB).

## Estructura del repositorio
```
.specify/memory/constitution.md
specs/001-escanear-tarjeta/{spec,plan,tasks}.md
src/
  captura.ts  preprocesado.ts  ocr.ts  separador.ts  vcard.ts  entrega.ts
  ui/  main.ts  estilos.css
public/
  tesseract/   (worker, núcleo WASM, datos de idioma)
  iconos/  manifest.webmanifest
tests/
  unit/ (separador, vcard)  e2e/ (Playwright)  fixtures/ (tarjetas de ejemplo)
```

## Riesgos
| Riesgo | Mitigación |
|---|---|
| iOS no abre el `.vcf` dentro de la PWA instalada | Prototipo en la tarea T001; plan B con descarga o abrir en Safari |
| OCR lento o impreciso | Preprocesado de imagen; limitar idiomas; el usuario siempre corrige |
| Tamaño de descarga de los idiomas | Solo los idiomas necesarios; descarga única en caché |
| La foto hace que el `.vcf` sea muy pesado o iOS la ignore | Reducir tamaño; probar en T001 un `.vcf` con foto |
