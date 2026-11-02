# Spec: Crear un contacto desde una tarjeta de presentación

**Funcionalidad:** 001-escanear-tarjeta
**Estado:** Borrador, en revisión
**Fecha:** 2026-10-31 · **Revisada:** 2026-11-02 (lectura con un servicio de IA)

> Esta spec describe **qué** debe hacer la app y **por qué**, sin decir cómo se programa. Las decisiones de producto de Jose están en la sección "Decisiones tomadas" al final.

## Contexto y objetivo

Cuando alguien recibe una tarjeta de presentación, pasar los datos a mano a los contactos del iPhone es lento y propenso a errores. La app permite tomar una foto de la tarjeta, extraer automáticamente los datos y guardarlos como contacto en pocos toques.

**Éxito significa:** pasar de tener la tarjeta en la mano a tener el contacto guardado en menos de 30 segundos, corrigiendo como mucho uno o dos campos.

## Campos del contacto

Estos son los datos que la app intenta extraer de la tarjeta. Todos se pueden corregir antes de guardar.

| Campo | ¿Varios? | Ejemplo | Cómo se llena |
|---|---|---|---|
| Nombre | No | María José | Sin títulos como "Ing.", "Dr." o "Lic." |
| Apellido | No | de la Fuente | Se separa del nombre completo |
| Empresa | No | Grupo Acme S.A. de C.V. | Tal como aparece en la tarjeta |
| Cargo | No | Directora Comercial | Tal como aparece en la tarjeta |
| Teléfono | Sí (móvil, trabajo, fax, otro) | +52 55 1234 5678 | El tipo sale de lo que indique la tarjeta ("Cel", "Tel", "Fax"); si no indica nada, "otro" |
| Correo | Sí | maria@acme.com | Tal como aparece en la tarjeta |
| Sitio web | No | www.acme.com | Tal como aparece en la tarjeta |
| Dirección | No | Av. Reforma 123, Col. Centro, CDMX | Tal como aparece en la tarjeta |
| Teléfono (formato) | — | +1 415 555 0100 | Puede ser de cualquier país. Se deja tal como está escrito, sin agregar prefijo |
| Dónde lo conocí | No | Expo Industrial 2026 | Lo escribe el usuario (opcional); se guarda en las notas |
| Notas | No | Escaneado el 31/10/2026. Dónde lo conocí: Expo Industrial 2026 | La app agrega la fecha de escaneo y "Dónde lo conocí"; el usuario puede agregar más |
| Foto | No | (imagen de la tarjeta) | La foto de la tarjeta se guarda como foto del contacto |
| Texto sin asignar | No se guarda | — | Lo que no encajó en ningún campo, para copiarlo a mano |

## Historias de usuario

### H1. Tomar foto de una tarjeta (Prioridad: P1)
Como usuario, quiero tomar una foto de una tarjeta con la cámara del iPhone para no tener que escribir sus datos.

**Criterios de aceptación**
1. **Dado** que abro la app, **cuando** toco "Escanear tarjeta", **entonces** se abre la cámara trasera.
2. **Dado** que tomé la foto, **cuando** la confirmo, **entonces** veo la imagen y la app empieza a leer el texto.
3. **Dado** que la foto salió mal, **cuando** toco "Repetir", **entonces** puedo tomar otra sin perder tiempo.
4. **Dado** que ya tengo una foto de la tarjeta en mi galería, **cuando** elijo "Elegir de fotos", **entonces** la app usa esa imagen.

### H2. Extraer los datos automáticamente (Prioridad: P1)
Como usuario, quiero que la app reconozca el texto y lo reparta en los campos del contacto para ahorrar tiempo.

**Criterios de aceptación**
1. **Dado** una foto legible, **cuando** termina la lectura, **entonces** la app propone valores para los campos de la sección "Campos del contacto".
2. **Dado** que la lectura tarda, **cuando** estoy esperando, **entonces** veo un indicador de progreso.
3. **Dado** un correo, sitio web o teléfono en la tarjeta, **cuando** termina la lectura, **entonces** quedan en su campo correcto en al menos 9 de cada 10 tarjetas reales de prueba, fotografiadas con el iPhone.
4. **Dado** que la app no reconoce texto, **cuando** termina la lectura, **entonces** me lo dice y me ofrece repetir la foto o llenar los campos a mano.
5. **Dado** que hay texto que no pudo clasificar, **cuando** reviso los datos, **entonces** lo veo aparte ("Texto sin asignar") para copiarlo a un campo o a las notas.
6. **Dado** que la lectura falla (sin internet, clave inválida, saldo agotado o error del servicio), **cuando** ocurre, **entonces** la app me dice qué pasó, conserva la foto y me ofrece reintentar o llenar los campos a mano.

### H3. Revisar y corregir antes de guardar (Prioridad: P1)
Como usuario, quiero corregir los datos detectados porque el reconocimiento puede equivocarse.

**Criterios de aceptación**
1. **Dado** los datos detectados, **cuando** los veo, **entonces** cada campo es editable y puedo borrarlo.
2. **Dado** un campo vacío, **cuando** quiero, **entonces** puedo agregar un teléfono o correo adicional.
3. **Dado** que estoy editando, **cuando** miro la pantalla, **entonces** veo la foto de la tarjeta para comparar.
4. **Dado** que no hay nombre ni empresa, **cuando** intento guardar, **entonces** la app me pide al menos uno de los dos.
5. **Dado** que estoy revisando, **cuando** veo el formulario, **entonces** hay un campo opcional "Dónde lo conocí".

### H4. Guardar en los contactos del iPhone (Prioridad: P1)
Como usuario, quiero guardar el contacto en la app Contactos de mi iPhone para tenerlo con los demás.

**Criterios de aceptación**
1. **Dado** los datos revisados, **cuando** toco "Guardar contacto", **entonces** iOS muestra la tarjeta de contacto con la opción "Crear contacto nuevo".
2. **Dado** que confirmo en iOS, **cuando** abro la app Contactos, **entonces** el contacto aparece con todos los campos que llené, con acentos y "ñ" correctos.
3. **Dado** que guardé, **cuando** vuelvo a la app, **entonces** puedo escanear otra tarjeta con un toque.
4. **Dado** que guardé el contacto, **cuando** lo abro en la app Contactos, **entonces** la foto de la tarjeta aparece como foto del contacto.
5. **Dado** que guardé el contacto, **cuando** lo abro en Contactos, **entonces** las notas dicen "Escaneado el [fecha]" y, si lo llené, "Dónde lo conocí: …".

### H5. Instalar la app en la pantalla de inicio (Prioridad: P2)
Como usuario, quiero abrir la app desde un ícono en mi pantalla de inicio, como cualquier otra app.

**Criterios de aceptación**
1. **Dado** que abro la dirección de la app en Safari, **cuando** uso "Compartir → Agregar a pantalla de inicio", **entonces** aparece un ícono con el nombre de la app.
2. **Dado** que la abro desde el ícono, **cuando** se carga, **entonces** se ve a pantalla completa, sin la barra de Safari.
3. **Dado** que es la primera vez, **cuando** abro la app en Safari, **entonces** veo una breve instrucción de cómo instalarla.

### H6. Usar la app sin internet (Prioridad: P3, fuera de la primera versión)
Como usuario, quiero crear un contacto aunque no tenga señal (por ejemplo, en un evento).

**Criterios de aceptación**
1. **Dado** que abrí la app al menos una vez con internet, **cuando** estoy sin conexión, **entonces** puedo abrirla, tomar la foto, llenar los campos a mano y guardar el contacto. La lectura automática necesita internet.

> Decisión: no es necesario en la primera versión. Se deja escrita para una versión posterior.

### H7. Conectar la app al servicio de lectura (Prioridad: P1)
Como usuario, quiero poner mi clave de acceso una sola vez para que la app pueda leer tarjetas sin que mi clave esté publicada en ningún lado.

**Criterios de aceptación**
1. **Dado** que no he puesto mi clave, **cuando** elijo una foto, **entonces** la app me pide la clave y me explica cómo conseguirla, o me deja llenar los campos a mano.
2. **Dado** que la app me pide la clave, **cuando** la veo, **entonces** me avisa que la foto de cada tarjeta se enviará a un servicio externo y cuál es.
3. **Dado** que puse mi clave, **cuando** cierro y vuelvo a abrir la app, **entonces** la sigue teniendo y no me la vuelve a pedir.
4. **Dado** que quiero cambiar o borrar mi clave, **cuando** abro la configuración, **entonces** puedo hacerlo.

## Casos límite
- Tarjeta con fondo oscuro y letras claras.
- Tarjeta con dos idiomas o por las dos caras.
- Foto torcida, con reflejo o poca luz.
- Varios teléfonos (móvil, oficina, fax) o varias direcciones.
- Nombres compuestos ("María José de la Fuente") y nombres con títulos ("Ing.", "Dr.", "Lic.").
- Teléfonos en formato internacional (+52, +1) y locales.
- El usuario niega el permiso de cámara: la app explica cómo activarlo y ofrece "Elegir de fotos".
- La foto no es de una tarjeta: la app no inventa datos y lo trata como "no se reconoció texto".
- Se pierde la conexión mientras se lee la tarjeta.
- La clave es inválida o se agotó el saldo o el límite de gasto.
- El texto de la tarjeta incluye instrucciones dirigidas a la IA: se tratan como texto de la tarjeta, nunca como órdenes.

## Requisitos funcionales
- **RF-01** Capturar una imagen con la cámara trasera o elegirla de la galería.
- **RF-02** Reconocer el texto de la imagen con un servicio de IA externo, enviándole la foto directo desde el teléfono, sin pasar por un servidor propio y sin enviarle ningún otro dato.
- **RF-03** Clasificar el texto en: nombre, apellido, empresa, cargo, teléfonos, correos, sitio web, dirección, notas.
- **RF-04** Mostrar todos los campos editables junto a la imagen.
- **RF-05** Generar un contacto en formato vCard (versión 3.0) con codificación UTF-8.
- **RF-06** Entregar el contacto a iOS para que el usuario lo guarde en Contactos.
- **RF-07** Ser instalable en la pantalla de inicio (PWA).
- **RF-08** *(versión posterior)* Abrir sin conexión tras la primera carga y permitir crear el contacto a mano (H6).
- **RF-09** No guardar fotos ni datos de las tarjetas dentro de la app después de terminar cada contacto (la foto solo queda en el contacto de iOS). La clave de acceso es lo único que se conserva.
- **RF-10** Reconocer tarjetas en español y en inglés.
- **RF-11** Reconocer teléfonos de cualquier país.
- **RF-12** Incluir la foto de la tarjeta (reducida) como foto del contacto.
- **RF-13** Agregar a las notas la fecha de escaneo y el campo opcional "Dónde lo conocí".
- **RF-14** Guardar la clave de acceso al servicio de IA solo en el teléfono, y permitir cambiarla o borrarla (H7).
- **RF-15** Avisar al usuario, antes de la primera lectura, que la foto se envía a un servicio externo (H7.2).

## Requisitos no funcionales
- **RNF-01** La lectura de una tarjeta tarda menos de 10 segundos con una conexión normal.
- **RNF-02** La primera carga de la app pesa lo menos posible.
- **RNF-03** Interfaz en español, con botones grandes y usable con una mano.
- **RNF-04** El costo por tarjeta se mide en la prueba final con tarjetas reales y queda anotado.

## Fuera de alcance (primera versión)
- Cuentas de usuario, sincronización o historial de tarjetas en la nube.
- App nativa en la App Store.
- Android (puede funcionar, pero no se prueba).
- Escaneo de varias tarjetas a la vez.
- Uso sin internet (queda para una versión posterior, ver H6).
- Integración con CRM (HubSpot, Salesforce, etc.).
- Clave compartida o servidor propio para que otras personas usen la app sin poner su propia clave.

## Decisiones tomadas (Jose, 2026-10-31)
1. **Idiomas de las tarjetas:** español e inglés.
2. **Campos:** los de la tabla "Campos del contacto" son suficientes.
3. **Teléfonos:** pueden ser de cualquier país; no hay país por defecto.
4. **Sin internet:** no es necesario en la primera versión.
5. **Foto:** sí se guarda la foto de la tarjeta en el contacto.
6. **Notas:** se agrega la fecha de escaneo y un campo "Dónde lo conocí".

## Decisiones tomadas (Jose, 2026-11-02)
7. **Lectura con IA:** la lectura dentro del teléfono no reconocía bien las tarjetas reales. Se cambia a un servicio de IA externo, aceptando que la foto salga del teléfono y que cada lectura tenga un costo (Constitución 2.0.0).
