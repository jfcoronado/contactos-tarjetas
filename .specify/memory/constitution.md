# Constitución del proyecto: Contactos desde Tarjetas

La constitución son las reglas que no cambian de una funcionalidad a otra. Cada spec, plan y tarea debe respetarlas. Si algo choca con un principio, se cambia primero la constitución (con su versión) y después lo demás.

**Versión:** 2.0.0 · **Ratificada:** 2026-10-31 · **Última enmienda:** 2026-11-02

## Principios

### I. Privacidad primero (no negociable)
- La app no guarda fotos ni datos de las tarjetas fuera del teléfono. No hay servidor propio, ni base de datos en la nube, ni analítica de terceros.
- **Única excepción:** para leer una tarjeta, su foto se envía directo desde el teléfono a un único servicio de IA, solo cuando el usuario elige esa foto. No se le envía ningún otro dato.
- El servicio de IA se elige en el plan, que deja por escrito qué dice su política sobre conservar los datos y usarlos para entrenar modelos. No se usa un servicio que los emplee para entrenar.
- La clave de acceso al servicio se guarda solo en el teléfono del usuario, nunca en el código ni en el repositorio.
- El único servidor propio es el hosting estático (Cloudflare), que solo entrega los archivos de la app.

### II. Sin costos fijos
- La app es una PWA (aplicación web instalable). No requiere la cuenta de Apple Developer (99 USD/año) ni la App Store.
- El hosting usa un plan gratuito suficiente (Cloudflare) y las librerías son de código abierto.
- **Única excepción:** el servicio de IA se paga por uso, sin cuota fija, y su cuenta debe permitir un límite de gasto.

### III. Funciona en iPhone con Safari
- El objetivo principal es Safari en iOS (versión 17 o superior), abierto desde el navegador y desde "Agregar a pantalla de inicio".
- Toda funcionalidad se prueba en un iPhone real antes de darla por terminada.

### IV. El usuario siempre revisa antes de guardar
- La lectura automática se equivoca. La app nunca crea un contacto sin que el usuario vea y pueda corregir los datos.
- El contacto se guarda con el flujo nativo de iOS (archivo vCard `.vcf`), así el usuario confirma en la app Contactos.

### V. Simple antes que completo
- Primero el flujo mínimo: foto → lectura → campos editables → contacto. Funciones extra solo cuando el flujo mínimo funcione bien.
- Sin frameworks pesados si no hacen falta. Menos dependencias = menos cosas que se rompan.

### VI. Desarrollo guiado por specs (SDD)
- Orden de trabajo: constitución → spec (qué y por qué) → plan (cómo) → tareas → código.
- La spec no habla de tecnología; el plan sí.
- Cada criterio de aceptación de la spec debe poder verificarse con una prueba (automática o manual documentada).
- Los cambios de alcance se hacen primero en la spec, mediante pull request.

## Idioma
- Documentación, specs e interfaz de la app en español.

## Gobierno
- Esta constitución tiene prioridad sobre cualquier otro documento del repositorio.
- Cambios: por pull request, explicando el motivo y subiendo la versión (mayor = se quita o redefine un principio; menor = se agrega uno; parche = redacción).
