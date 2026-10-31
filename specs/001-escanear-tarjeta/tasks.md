# Tareas: Crear un contacto desde una tarjeta

**Funcionalidad:** 001-escanear-tarjeta · **Plan:** [plan.md](./plan.md)

> Lista ordenada de pasos pequeños. `[P]` = se puede hacer en paralelo con otras `[P]` de la misma fase. Entre paréntesis, la historia o criterio de la spec que cubre.

## Fase 0: Validar el riesgo principal
- [ ] **T001** Prototipo desechable: página mínima con un `.vcf` fijo, publicada en Cloudflare Pages. Probar en el iPhone de Jose, en Safari y como app instalada, la opción A (compartir) y la B (descarga). Anotar el resultado en `plan.md`. (H4.1)

## Fase 1: Base del proyecto
- [ ] **T002** Crear proyecto Vite + TypeScript, Vitest y Playwright (WebKit). Agregar `npm run dev`, `test`, `build`.
- [ ] **T003** Conectar el repositorio a Cloudflare Pages: cada PR genera una vista previa y `main` se publica.
- [ ] **T004** [P] Manifest de la PWA, íconos y nombre de la app. (H5.1, H5.2)

## Fase 2: Lógica sin interfaz (con pruebas primero)
- [ ] **T005** [P] Reunir 15–20 tarjetas de ejemplo (texto y fotos, con permiso o inventadas) en `tests/fixtures/`. Incluir los casos límite de la spec.
- [ ] **T006** [P] Pruebas del generador vCard: campos, varios teléfonos, acentos y "ñ", escape de comas y punto y coma. (RF-05, H4.2)
- [ ] **T007** Implementar `vcard.ts` hasta que pasen las pruebas.
- [ ] **T008** [P] Pruebas del separador con las tarjetas de ejemplo: correo, web y teléfono correctos en ≥ 90 %. (H2.1, H2.3, H2.5)
- [ ] **T009** Implementar `separador.ts` hasta que pasen las pruebas.

## Fase 3: Historia H1 + H2 (foto y lectura)
- [ ] **T010** `captura.ts`: cámara y galería; mensaje si se niega el permiso. (H1.1, H1.4)
- [ ] **T011** `preprocesado.ts`: orientación, tamaño, escala de grises.
- [ ] **T012** `ocr.ts`: Tesseract con archivos propios en `public/tesseract/`, progreso, manejo de "no se encontró texto". (H2.2, H2.4)
- [ ] **T013** Pantallas Inicio y Leyendo, con "Repetir". (H1.2, H1.3)

## Fase 4: Historias H3 + H4 (revisar y guardar)
- [ ] **T014** Pantalla Revisar: foto + campos editables, agregar/borrar teléfonos y correos, "Texto sin asignar". (H3.1–H3.3)
- [ ] **T015** Validación: nombre o empresa obligatorio. (H3.4)
- [ ] **T016** `entrega.ts` con la opción ganadora de T001 y respaldo. (H4.1)
- [ ] **T017** Limpiar foto y datos tras guardar; botón "Escanear otra". (H4.3, RF-09)
- [ ] **T018** Prueba de punta a punta con Playwright: imagen de ejemplo → formulario → vCard generado.

## Fase 5: Historias H5 + H6 (instalación y sin internet)
- [ ] **T019** Ayuda de instalación al abrir en Safari sin instalar. (H5.3)
- [ ] **T020** Service worker con `vite-plugin-pwa`: guardar app y datos de idioma. (H6.1, RF-08)

## Fase 6: Verificación final
- [ ] **T021** Prueba manual en iPhone con 10 tarjetas reales; medir tiempo (< 30 s) y precisión. Anotar resultados.
- [ ] **T022** Prueba en modo avión (H6.1).
- [ ] **T023** Actualizar el README con la dirección de la app y cómo instalarla.
