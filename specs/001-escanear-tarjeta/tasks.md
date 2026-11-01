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
- [x] **T008** [P] Pruebas del separador con las tarjetas de ejemplo: correo, web y teléfono correctos en ≥ 90 %. (H2.1, H2.3, H2.5)
- [x] **T009** Implementar `separador.ts` hasta que pasen las pruebas.

## Fase 3: Historia H1 + H2 (foto y lectura)
- [x] **T010** `captura.ts`: cámara y galería; mensaje si se niega el permiso. (H1.1, H1.4)
- [x] **T011** `preprocesado.ts`: orientación, tamaño, escala de grises; además, versión reducida en JPEG para la foto del contacto. (RF-12)
- [x] **T012** `ocr.ts`: Tesseract con archivos propios en `public/tesseract/`, progreso, manejo de "no se encontró texto". (H2.2, H2.4)
- [x] **T013** Pantallas Inicio y Leyendo, con "Repetir". (H1.2, H1.3) _(Incluye una pantalla de resultado provisional, de solo lectura, para probar el OCR en el iPhone; T014 la cambia por "Revisar".)_

## Fase 4: Historias H3 + H4 (revisar y guardar)
- [ ] **T014** Pantalla Revisar: foto + campos editables, agregar/borrar teléfonos y correos, "Texto sin asignar", campo "Dónde lo conocí". (H3.1–H3.3, H3.5)
- [ ] **T015** Validación: nombre o empresa obligatorio. (H3.4)
- [ ] **T016** `entrega.ts` con la opción ganadora de T001 (B, descarga con enlace blob) y respaldo (A, compartir). (H4.1)
- [ ] **T017** Limpiar foto y datos tras guardar; botón "Escanear otra". (H4.3, RF-09)
- [ ] **T018** Prueba de punta a punta con Playwright: imagen de ejemplo → formulario → vCard generado.

## Fase 5: Historia H5 (instalación)
- [ ] **T019** Ayuda de instalación al abrir en Safari sin instalar. (H5.3)

## Fase 6: Verificación final
- [ ] **T020** Prueba manual en iPhone con 10 tarjetas reales; medir tiempo (< 30 s) y precisión. Anotar resultados.
- [ ] **T021** Actualizar el README con la dirección de la app y cómo instalarla.

## Versión posterior (no se hace ahora)
- [ ] **T-OFF-1** Service worker con `vite-plugin-pwa`: guardar app y datos de idioma. (H6.1, RF-08)
- [ ] **T-OFF-2** Prueba en modo avión. (H6.1)
