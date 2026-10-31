# Constitución del proyecto: Contactos desde Tarjetas

La constitución son las reglas que no cambian de una funcionalidad a otra. Cada spec, plan y tarea debe respetarlas. Si algo choca con un principio, se cambia primero la constitución (con su versión) y después lo demás.

**Versión:** 1.0.0 · **Ratificada:** 2026-10-31

## Principios

### I. Privacidad primero (no negociable)
- Las fotos de las tarjetas y los datos extraídos **nunca salen del teléfono**. No hay servidor propio, ni base de datos en la nube, ni analítica de terceros.
- El reconocimiento de texto (OCR) se hace en el propio dispositivo.
- El único servidor es el hosting estático (Cloudflare Pages), que solo entrega los archivos de la app.

### II. Sin costos obligatorios
- La app es una PWA (aplicación web instalable). No requiere la cuenta de Apple Developer (99 USD/año) ni la App Store.
- Solo se usan servicios con plan gratuito suficiente (Cloudflare Pages) y librerías de código abierto.

### III. Funciona en iPhone con Safari
- El objetivo principal es Safari en iOS (versión 17 o superior), abierto desde el navegador y desde "Agregar a pantalla de inicio".
- Toda funcionalidad se prueba en un iPhone real antes de darla por terminada.

### IV. El usuario siempre revisa antes de guardar
- El OCR se equivoca. La app nunca crea un contacto sin que el usuario vea y pueda corregir los datos.
- El contacto se guarda con el flujo nativo de iOS (archivo vCard `.vcf`), así el usuario confirma en la app Contactos.

### V. Simple antes que completo
- Primero el flujo mínimo: foto → texto → campos editables → contacto. Funciones extra solo cuando el flujo mínimo funcione bien.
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
