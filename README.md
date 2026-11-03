# Contactos desde Tarjetas

Aplicación para iPhone (PWA) que crea contactos automáticamente a partir de fotos de tarjetas de presentación. Para leer cada tarjeta, la foto se envía directo desde el teléfono a la API de Claude (Anthropic), con una clave propia que se guarda solo en el teléfono y se paga por uso.

## Usar la app

Dirección: https://contactos-tarjetas.jfcoronado.workers.dev

### Instalarla en el iPhone

1. Abre la dirección en Safari.
2. Toca **Compartir**, el cuadrado con una flecha hacia arriba.
3. Elige **Agregar a pantalla de inicio** y toca **Agregar**.

### Poner la clave

1. Crea una clave de API en la [Consola de Claude](https://platform.claude.com/). Conviene poner un límite de gasto en la cuenta.
2. Abre la app desde el ícono, entra a **Configuración** y guarda la clave.

Sin clave también puedes llenar los campos a mano.

## Estado

La primera versión ya funciona y se probó en un iPhone, pero falta medirla con 10 tarjetas reales ([T020](specs/001-escanear-tarjeta/tasks.md), pospuesta): no hay datos de cuántos campos hay que corregir ni del tiempo total por tarjeta. También queda pendiente el uso sin conexión (T-OFF-1 y T-OFF-2).

## Cómo está organizado (SDD)

1. [Constitución](.specify/memory/constitution.md): principios que no cambian.
2. [Spec](specs/001-escanear-tarjeta/spec.md): qué hace la app y cómo sabemos que funciona.
3. [Plan](specs/001-escanear-tarjeta/plan.md): cómo se construye (tecnologías y diseño).
4. [Tareas](specs/001-escanear-tarjeta/tasks.md): pasos ordenados para programarla.
