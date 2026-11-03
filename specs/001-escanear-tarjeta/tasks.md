# Tareas: Crear un contacto desde una tarjeta

**Funcionalidad:** 001-escanear-tarjeta · **Plan:** [plan.md](./plan.md)

> Lista ordenada de pasos pequeños. `[P]` = se puede hacer en paralelo con otras `[P]` de la misma fase. Entre paréntesis, la historia o criterio de la spec que cubre.

## Fase 0: Validar el riesgo principal
- [x] **T001** Prototipo desechable: página mínima con un `.vcf` fijo, publicada en Cloudflare Pages. Probar en el iPhone de Jose, en Safari y como app instalada, la opción A (compartir) y la B (descarga), con un `.vcf` que incluya foto y notas. Anotar el resultado en `plan.md`. (H4.1)

## Fase 1: Base del proyecto
- [x] **T002** Crear proyecto Vite + TypeScript, Vitest y Playwright (WebKit). Agregar `npm run dev`, `test`, `build`. _(Nota: la prueba e2e con WebKit no corre en la computadora de Jose, porque Playwright pide librerías de Ubuntu 24.04; se ejecuta en GitHub Actions, `.github/workflows/ci.yml`.)_
- [x] **T003** Conectar el repositorio a Cloudflare (Workers con archivos estáticos, `wrangler.jsonc`): `main` se publica en https://contactos-tarjetas.jfcoronado.workers.dev. _(La vista previa por PR se descartó por ahora: Cloudflare exige que el nombre del Worker coincida y no encaja con builds por rama; los builds de ramas están desactivados y el CI de GitHub prueba cada PR. Se puede retomar con GitHub Actions.)_
- [x] **T004** [P] Manifest de la PWA, íconos y nombre de la app. (H5.1, H5.2)

## Fase 2: Lógica sin interfaz (con pruebas primero)
- [x] **T005** [P] Reunir 15–20 tarjetas de ejemplo (texto y fotos, con permiso o inventadas) en `tests/fixtures/`. Incluir tarjetas en español y en inglés, teléfonos de varios países y los casos límite de la spec. (RF-10, RF-11) _(Hecho con 19 tarjetas inventadas, solo texto del OCR + altura de línea, en `tests/fixtures/tarjetas.ts`. Las fotos reales se reúnen aparte para T012 y T020.)_
- [x] **T006** [P] Pruebas del generador vCard: campos, varios teléfonos, acentos y "ñ", escape de comas y punto y coma, foto en base64, notas con fecha y "Dónde lo conocí". (RF-05, RF-12, RF-13, H4.2, H4.4, H4.5)
- [x] **T007** Implementar `vcard.ts` hasta que pasen las pruebas.
- [x] **T008** [P] Pruebas del separador con las tarjetas de ejemplo: correo, web y teléfono correctos en ≥ 90 %. (H2.1, H2.3, H2.5) _(Se elimina en T026.)_
- [x] **T009** Implementar `separador.ts` hasta que pasen las pruebas. _(Se elimina en T026.)_

## Fase 3: Historia H1 + H2 (foto y lectura)
- [x] **T010** `captura.ts`: cámara y galería; mensaje si se niega el permiso. (H1.1, H1.4)
- [x] **T011** `preprocesado.ts`: orientación, tamaño, escala de grises; además, versión reducida en JPEG para la foto del contacto. (RF-12)
- [x] **T012** `ocr.ts`: Tesseract con archivos propios en `public/tesseract/`, progreso, manejo de "no se encontró texto". (H2.2, H2.4) _(Se elimina en T026.)_
- [x] **T013** Pantallas Inicio y Leyendo, con "Repetir". (H1.2, H1.3) _(Incluye una pantalla de resultado provisional, de solo lectura, para probar el OCR en el iPhone; T014 la cambia por "Revisar".)_

## Fase 3B: Lectura con IA (H2, H7)
- [x] **T022** Prueba desechable en el iPhone de Jose: página mínima que recibe la clave y una foto, y llama a la API. Con 10 tarjetas reales, comparar `claude-opus-5-5` y `claude-haiku-5-5` en aciertos, tiempo y costo. Comprobar que la cuenta permite poner un límite de gasto. Elegir el modelo y anotar los resultados en `plan.md`. Si la llamada desde el iPhone no funciona o la lectura no mejora, parar y revisar el plan. (H2.3, RNF-01, RNF-04) _(Resultados anotados en `plan.md`: se elige `claude-haiku-5-5`, con un límite de gasto de 20 USD en la cuenta.)_
- [x] **T023** [P] Pruebas e implementación de `lector.ts`, con la API simulada: petición, validación del JSON, tarjeta sin texto y cada error de la tabla del plan. (H2.1, H2.4, H2.5, H2.6, RF-02)
- [x] **T024** [P] `clave.ts` y pantalla Configuración: pedir, guardar, cambiar y borrar la clave, con el aviso de envío a Anthropic. Agregar la `Content-Security-Policy`. Comprobar en el iPhone que la clave se conserva, en Safari y como app instalada. (H7.1–H7.4, RF-14, RF-15)
- [x] **T025** Conectar la lectura al flujo: JPEG a color en `preprocesado.ts`, barra indeterminada, mensajes de error con reintentar o llenar a mano. Medir lo que descarga el teléfono. (H1.2, H2.2, H2.6, RNF-02)
- [x] **T026** Quitar Tesseract.js, sus datos de idioma, `scripts/copiar-tesseract.mjs`, `ocr.ts`, `separador.ts` y sus pruebas. Conservar las tarjetas de ejemplo solo si `vcard.test.ts` las sigue usando. Actualizar las pruebas e2e con la API simulada y la frase del README sobre el reconocimiento. Quitar de `public/_headers` lo que solo necesita Tesseract (`'wasm-unsafe-eval'` y `worker-src`). (Constitución V)

## Fase 4: Historias H3 + H4 (revisar y guardar)
- [x] **T014** Pantalla Revisar: foto + campos editables, agregar/borrar teléfonos y correos, "Texto sin asignar", campo "Dónde lo conocí". Agregar "Llenar a mano", que T025 no pudo incluir porque aún no hay formulario. (H2.4, H2.6, H3.1–H3.3, H3.5, H7.1)
- [x] **T015** Validación: nombre o empresa obligatorio. (H3.4)
- [x] **T016** `entrega.ts` con la opción ganadora de T001 (B, descarga con enlace blob) y respaldo (A, compartir). (H4.1)
- [x] **T017** Limpiar foto y datos tras guardar; botón "Escanear otra". (H4.3, RF-09)
- [x] **T018** Prueba de punta a punta con Playwright y la API simulada: imagen de ejemplo → formulario → vCard generado.

## Fase 5: Historia H5 (instalación)
- [x] **T019** Ayuda de instalación al abrir en Safari sin instalar. (H5.3)

## Fase 6: Verificación final
- [ ] **T020** Prueba manual en iPhone con 10 tarjetas reales; medir tiempo (< 30 s), precisión y costo por tarjeta. Anotar resultados. (H2.3, RNF-04) _(Pospuesta por decisión de Jose el 2026-11-03: no se hizo la medición.)_
- [x] **T021** Actualizar el README con la dirección de la app y cómo instalarla.

## Versión posterior (no se hace ahora)
- [ ] **T-OFF-1** Service worker con `vite-plugin-pwa`: guardar la app para llenar los campos a mano sin conexión. (H6.1, RF-08)
- [ ] **T-OFF-2** Prueba en modo avión. (H6.1)
