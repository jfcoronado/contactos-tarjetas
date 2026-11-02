# Contactos desde Tarjetas

Aplicación para iPhone (PWA) que crea contactos automáticamente a partir de fotos de tarjetas de presentación. Para leer cada tarjeta, la foto se envía directo desde el teléfono a la API de Claude (Anthropic), con una clave propia que se guarda solo en el teléfono y se paga por uso.

## Estado

Etapa de construcción (Spec-Driven Development). La base del proyecto ya está publicada en https://contactos-tarjetas.jfcoronado.workers.dev; avanza según las [tareas](specs/001-escanear-tarjeta/tasks.md).

## Cómo está organizado (SDD)

1. [Constitución](.specify/memory/constitution.md): principios que no cambian.
2. [Spec](specs/001-escanear-tarjeta/spec.md): qué hace la app y cómo sabemos que funciona.
3. [Plan](specs/001-escanear-tarjeta/plan.md): cómo se construye (tecnologías y diseño).
4. [Tareas](specs/001-escanear-tarjeta/tasks.md): pasos ordenados para programarla.
