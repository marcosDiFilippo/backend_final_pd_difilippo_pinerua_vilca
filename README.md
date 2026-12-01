# PataSana — Sistema de gestión veterinaria

> Aplicación integral para la gestión de una clínica veterinaria, compuesta por una aplicación web, una aplicación móvil Android y una API REST centralizada.

**Trabajo Integrador — Instituto Da Vinci**  
**Integrantes:** Marcos Di Filippo · Daniela Piñerua · Gianluca Vilca

---

## 1. Descripción general

**PataSana** es un sistema de gestión para una clínica veterinaria. Su objetivo es centralizar la información y las operaciones habituales de la clínica en una única plataforma, facilitando la administración de clientes, mascotas, turnos, tratamientos, historiales clínicos y pagos.

El sistema contará con dos aplicaciones cliente independientes:

- **Aplicación web:** desarrollada con React. Está orientada al uso desde computadoras y ofrece interfaces de gestión adaptadas a cada rol.
- **Aplicación móvil:** desarrollada de forma nativa para Android con Java y Android Studio. Permitirá acceder a las funcionalidades correspondientes desde un teléfono.

Ambas aplicaciones consumirán una **API REST** (interfaz HTTP que permite que distintos sistemas intercambien información) centralizada. La API será responsable de aplicar las reglas del negocio, consultar y modificar la base de datos y controlar los permisos.

La autenticación tendrá dos mecanismos. La **web** usará un JWT propio emitido por Express. **Android** usará **Firebase Authentication**. MySQL almacenará perfiles, hashes bcrypt, roles y sesiones web. Firebase administrará la identidad mobile.

De esta manera, las dos aplicaciones compartirán el mismo backend y la misma información. Una operación realizada desde la web deberá reflejarse también en la aplicación móvil, y viceversa.

## 2. Objetivos del proyecto

- Desarrollar un sistema que permita gestionar las operaciones principales de una clínica veterinaria.
- Ofrecer una experiencia de uso desde web y dispositivos Android.
- Centralizar los datos del negocio en una única base de datos relacional.
- Implementar JWT web y Firebase Authentication mobile.
- Diferenciar las funcionalidades disponibles según el rol del usuario.
- Evitar duplicar reglas de negocio en los dos clientes: las validaciones y permisos importantes se resolverán en la API.
- Mantener una arquitectura desacoplada, donde las aplicaciones cliente se comuniquen con el backend mediante endpoints REST.

## 3. Alcance funcional

El sistema contempla cuatro perfiles de usuario:

| Rol | Descripción general |
|---|---|
| `client` | Cliente de la veterinaria y dueño de una o más mascotas. |
| `veterinarian` | Profesional responsable de atender mascotas, consultar historiales e indicar tratamientos. |
| `receptionist` | Personal encargado de la atención administrativa, agenda, clientes y pagos. |
| `admin` | Administrador con acceso a la gestión general del sistema. |

Las funcionalidades se habilitarán de acuerdo con el rol. No todos los usuarios podrán consultar o modificar la misma información.

### 3.1. Funcionalidades del cliente

El cliente podrá gestionar la información relacionada con sus mascotas y consultar los servicios recibidos en la veterinaria.

- **Inicio / panel personal**
  - Visualizar un resumen de sus mascotas.
  - Consultar próximos turnos.
  - Acceder rápidamente a tratamientos, historial clínico y pagos.

- **Mascotas**
  - Listar sus mascotas.
  - Registrar una nueva mascota.
  - Consultar el detalle de cada mascota.
  - Editar sus datos.
  - Consultar información básica como nombre, especie, raza, sexo, fecha de nacimiento y peso.
  - Subir, reemplazar o quitar una foto JPEG.
  - No podrá acceder a mascotas pertenecientes a otros clientes.

- **Turnos**
  - Consultar sus turnos.
  - Solicitar un nuevo turno para una de sus mascotas.
  - Seleccionar fecha y horario disponible.
  - Indicar el motivo de la consulta.
  - Consultar el veterinario asignado, fecha, hora, estado e importe.
  - Consultar cambios de estado del turno.
  - Cancelar un turno cuando las reglas del sistema lo permitan.

- **Tratamientos**
  - Consultar los tratamientos indicados para sus mascotas.
  - Ver el nombre, descripción, veterinario responsable, fecha de inicio, estado y cantidad de sesiones.
  - Consultar el progreso y las sesiones asociadas al tratamiento.

- **Historial clínico**
  - Consultar el historial de cada mascota.
  - Visualizar las atenciones realizadas y los tratamientos asociados.
  - Consultar fechas, motivos, observaciones y profesionales intervinientes según la información registrada.

- **Pagos**
  - Consultar los pagos asociados a sus turnos.
  - Visualizar importes, fechas y medios de pago.
  - Consultar el estado económico de sus atenciones según los pagos registrados.

- **Perfil**
  - Consultar sus datos personales.
  - Modificar los datos de perfil que el sistema habilite.

### 3.2. Funcionalidades del veterinario

El veterinario podrá organizar su agenda y acceder a la información clínica de las mascotas que atiende.

- **Inicio / panel**
  - Visualizar un resumen de su actividad.
  - Consultar próximos turnos y tareas relacionadas con su agenda.

- **Agenda**
  - Visualizar turnos en formato calendario.
  - Consultar la agenda por día y semana.
  - Identificar horarios ocupados y disponibles.
  - Consultar el detalle de cada turno.
  - Acceder a la información de la mascota y del cliente asociado.

- **Mascotas**
  - Consultar las mascotas registradas en la clínica.
  - Acceder a sus datos, a su foto y a la información necesaria para la atención.

- **Turnos**
  - Consultar los turnos que tiene asignados.
  - Visualizar motivo, fecha, hora, mascota y estado.
  - Registrar observaciones y actualizar el estado de una atención según los permisos definidos.
  - Crear sesiones de sus propios tratamientos.
  - Completar sus turnos con notas clínicas.

- **Tratamientos**
  - Crear tratamientos para una mascota.
  - Indicar nombre, descripción, fecha de inicio y cantidad total de sesiones.
  - Consultar, actualizar y eliminar sus propios tratamientos.
  - Registrar y consultar las sesiones del tratamiento mediante los turnos asociados.

- **Historial clínico**
  - Consultar el historial de las mascotas.
  - Revisar atenciones realizadas y tratamientos.
  - Incorporar observaciones clínicas a través de las operaciones habilitadas para el profesional.

- **Perfil**
  - Consultar y actualizar los datos personales permitidos.

### 3.3. Funcionalidades de recepción

El personal de recepción podrá gestionar las tareas administrativas y coordinar la atención de la clínica.

- **Inicio / panel**
  - Consultar un resumen de la actividad administrativa.
  - Acceder a la agenda, turnos, clientes y pagos.

- **Agenda**
  - Visualizar los turnos en un calendario.
  - Consultar la disponibilidad de los veterinarios.
  - Crear turnos desde el calendario o desde una acción de nuevo turno.
  - Seleccionar cliente, mascota, veterinario, fecha, horario y motivo.
  - Evitar asignar turnos en horarios ocupados.
  - Consultar turnos por día y semana.

- **Turnos**
  - Listar y consultar turnos de la clínica.
  - Registrar turnos regulares y sesiones de tratamiento para los clientes.
  - Confirmar, reprogramar, modificar, cancelar o eliminar turnos según las reglas del sistema.
  - Registrar notas administrativas o clínicas.
  - Eliminar turnos con confirmación previa, incluyendo sus pagos asociados.
  - Consultar el estado de cada turno.

- **Tratamientos**
  - Consultar, crear, editar y eliminar tratamientos de cualquier veterinario.
  - Asignar el veterinario responsable al crear un tratamiento.
  - Consultar el progreso de las sesiones.

- **Clientes**
  - Consultar el listado de clientes.
  - Buscar clientes y acceder a sus datos.
  - Consultar las mascotas asociadas a cada cliente y su foto para facilitar la gestión de turnos.

- **Pagos**
  - Registrar pagos correspondientes a turnos.
  - Indicar importe, fecha y medio de pago.
  - Consultar pagos registrados.

### 3.4. Funcionalidades del administrador

El administrador tendrá una visión global del sistema y podrá gestionar sus principales recursos.

- **Dashboard**
  - Visualizar indicadores generales de la clínica.
  - Consultar información resumida de turnos, usuarios, tratamientos y pagos.
  - Consultar el balance económico a partir de los pagos registrados.

- **Usuarios**
  - Listar usuarios.
  - Crear usuarios o habilitar perfiles según el procedimiento administrativo.
  - Consultar y editar datos.
  - Asignar o modificar roles mediante operaciones autorizadas.
  - Activar o desactivar usuarios.

- **Turnos**
  - Consultar los turnos de toda la clínica.
  - Filtrar y revisar turnos.
  - Gestionar turnos según los permisos administrativos.

- **Tratamientos**
  - Consultar, crear, editar y eliminar tratamientos de toda la clínica.
  - Asignar el veterinario responsable.
  - Revisar su estado, progreso y la información asociada.

- **Historial clínico**
  - Consultar historiales de las mascotas para tareas de administración y supervisión, respetando las reglas de acceso establecidas.

- **Pagos y balance**
  - Consultar los pagos registrados.
  - Revisar importes por período y la información económica disponible.
  - Consultar el balance general de la clínica.

## 4. Reglas generales del negocio

Las siguientes reglas definen el comportamiento esperado de las funcionalidades principales. Las validaciones críticas deben ejecutarse en el backend, aunque los clientes también puedan validar datos para mejorar la experiencia de uso.

### 4.1. Usuarios y roles

- Cada usuario de la aplicación tendrá un perfil propio en la base de datos.
- Cada perfil estará vinculado a una cuenta de Firebase Authentication mediante su `firebase_uid`.
- Los roles posibles son `client`, `veterinarian`, `receptionist` y `admin`.
- El registro público, cuando esté habilitado, creará usuarios con rol `client`.
- Un usuario no podrá asignarse a sí mismo un rol privilegiado enviando un valor desde la aplicación.
- La creación o asignación de roles privilegiados deberá realizarse mediante un proceso administrativo autorizado.
- Un usuario desactivado no podrá utilizar los recursos protegidos de la API.

### 4.2. Mascotas

- Cada mascota tendrá un único dueño registrado.
- Un cliente solo podrá consultar y gestionar sus propias mascotas.
- El personal veterinario y los roles administrativos accederán a las mascotas según sus permisos.
- Cada mascota puede tener una foto JPEG. La foto se guarda en MySQL, no en Firestore.
- El cliente dueño o un administrador pueden subir, reemplazar o borrar la foto.
- El cliente dueño, el veterinario, la recepción y el administrador pueden ver la foto.
- Las mascotas relacionadas con turnos o tratamientos no deben eliminarse físicamente si eso implica perder información histórica. Se priorizará la desactivación cuando corresponda.

### 4.3. Turnos y agenda

- Cada turno corresponde a una mascota y tiene un veterinario asignado.
- Un turno puede estar asociado opcionalmente a un tratamiento.
- Los estados contemplados son `pending`, `confirmed`, `completed` y `cancelled`.
- La agenda utiliza bloques de 30 minutos, dentro de la franja de 09:00 a 17:30.
- No se deben asignar dos turnos activos que se superpongan para un mismo veterinario.
- Los turnos cancelados no deben bloquear un horario.
- La disponibilidad debe comprobarse en el backend y de forma transaccional para evitar que dos solicitudes simultáneas reserven el mismo horario.
- El cliente crea turnos `pending` y no puede reservar fechas ni horarios pasados.
- Recepción, admin y veterinario crean turnos `confirmed` y pueden registrar fechas pasadas para atenciones históricas.
- Solo el veterinario asignado puede completar un turno y debe registrar notas.
- Veterinario, recepción y admin pueden enviar `notes`; el cliente no.
- `PUT` reemplaza todo el turno y `PATCH` lo modifica parcialmente. El cliente solo usa `PATCH` para cancelar.
- `DELETE` elimina físicamente el turno y sus pagos asociados dentro de una transacción.
- Completar una sesión no cierra automáticamente el tratamiento; el cierre será una funcionalidad separada.
- El importe base de referencia definido en la aplicación original para una consulta es de $10.000. Debe centralizarse como una configuración del sistema y no repetirse como un valor fijo en distintas pantallas.

### 4.4. Tratamientos y sesiones

- Un tratamiento pertenece a una mascota y tiene un veterinario responsable.
- Un tratamiento puede contemplar una o varias sesiones.
- Las sesiones concretas se representan mediante turnos asociados al tratamiento.
- El veterinario puede crear, editar y eliminar solo sus propios tratamientos.
- Recepción y admin pueden crear, editar y eliminar tratamientos de toda la clínica.
- Al crear, el veterinario se asigna a sí mismo; recepción y admin indican el veterinario.
- Los estados de tratamiento son `active` y `completed`; `cancelled` queda para registros legacy.
- `DELETE` elimina el tratamiento, todas sus sesiones y todos sus pagos en una transacción.
- El avance del tratamiento se consulta a partir de sus sesiones y del total previsto.
- `totalSessions` no puede quedar por debajo de las sesiones completadas y agendadas.
- Completar un tratamiento no cancela sesiones pendientes.
- No se expone un endpoint de sesiones en esta fase.

### 4.5. Historial clínico

- El historial clínico pertenece conceptualmente a una mascota.
- No se almacenará como una entidad duplicada independiente.
- Se construirá a partir de los turnos realizados/completados y los tratamientos asociados a la mascota.
- La información clínica debe conservar su relación con la mascota y el profesional que intervino.

### 4.6. Pagos

- Cada pago corresponde a un turno.
- Se contemplan los medios de pago `cash`, `transfer` y `card`.
- Un turno puede tener más de un pago, permitiendo representar pagos parciales.
- Cada pago registra el usuario que lo cargó.
- El balance se calculará a partir de los pagos almacenados y no de valores ingresados manualmente en el dashboard.

## 5. Arquitectura general

PataSana tendrá tres componentes principales:

```text
┌────────────────────────┐       ┌────────────────────────┐
│     Aplicación Web     │       │   Aplicación Android   │
│                        │       │                        │
│      React + Vite      │       │     Java + Android     │
│                        │       │        Studio          │
└───────────┬────────────┘       └───────────┬────────────┘
            │                                │
            │       HTTPS / REST API          │
            └───────────────┬────────────────┘
                            │
                 ┌──────────▼──────────┐
                 │     Backend API     │
                 │   Node.js + Express │
                 │                     │
                 │ Autenticación       │
                 │ Autorización        │
                 │ Reglas de negocio   │
                 │ Acceso a datos      │
                 └───────┬───────┬─────┘
                         │       │
                ┌────────▼───┐   │
                │   MySQL    │   │
                │            │   │
                │ Datos del  │   │
                │  negocio   │   │
                └────────────┘   │
                                 │
                       ┌─────────▼─────────┐
                       │ Firebase Admin SDK│
                       │ Verificación de   │
                       │ Firebase ID Token │
                       └─────────┬─────────┘
                                 │
                       ┌─────────▼─────────┐
                       │ Firebase Auth     │
                       │ Identidad y       │
                       │ credenciales      │
                       └───────────────────┘
```

### 5.1. Aplicación web

- Tecnología: React 19 y Vite.
- Lenguaje: JavaScript.
- Navegación mediante rutas.
- Interfaz responsive (adaptable a distintos tamaños de pantalla).
- Vistas y acciones condicionadas por el rol.
- Consumo de la API REST mediante una capa de servicios/API por funcionalidad.
- La aplicación no se conectará directamente a MySQL.

La aplicación web existente constituye la base de esta parte del proyecto. Su organización funcional y sus pantallas deberán adaptarse a la nueva arquitectura desacoplada.

### 5.2. Aplicación móvil Android

- Tecnología: Android Studio y Java.
- Interfaz nativa mediante layouts XML.
- Navegación entre Activities y/o componentes de interfaz según la organización de la aplicación.
- Consumo de la misma API REST utilizada por la web, mediante Retrofit.
- Uso de Firebase Authentication para iniciar y mantener la sesión.
- Uso de Glide para la carga de imágenes cuando corresponda.
- Interfaz y navegación adaptadas a dispositivos móviles.
- La aplicación no se conectará directamente a MySQL.

La aplicación móvil implementará los flujos funcionales necesarios para que los usuarios puedan realizar desde Android las operaciones que les correspondan por rol.

### 5.3. Backend y API REST

- Tecnología prevista: Node.js y Express.
- Expondrá endpoints HTTP para las funcionalidades del sistema.
- Validará los datos recibidos.
- Verificará la identidad del usuario autenticado.
- Aplicará autorización según el rol y la propiedad de los recursos.
- Ejecutará las reglas de negocio.
- Consultará y modificará MySQL.
- Devolverá respuestas JSON con códigos HTTP adecuados.
- Será la única capa que tendrá acceso directo a la base de datos.

Los dos frontends deberán consumir esta API; no deben implementar reglas de negocio críticas por su cuenta.

### 5.4. Base de datos MySQL

MySQL será la fuente de verdad de los datos del dominio de PataSana.

Las tablas principales serán:

- `users`: perfil del usuario, contraseña web, UID de Firebase, rol y estado.
- `auth_tokens`: sesiones web con hash de token y revocación.
- `pets`: mascotas, sus dueños y una foto JPEG opcional.
- `appointments`: turnos y agenda.
- `treatments`: tratamientos indicados.
- `payments`: pagos asociados a turnos.

El historial clínico se obtendrá combinando los turnos completados y los tratamientos de una mascota. No tendrá una tabla independiente en esta primera versión.

La estructura detallada, los atributos, las relaciones y las restricciones se documentan en `database.md`. El script de creación se encuentra en `script.sql`.

#### 5.4.1. Fotos de mascotas

- La foto se guarda en la misma tabla `pets`, en las columnas `photo_data`, `photo_mime`, `photo_size`, `photo_sha256` y `photo_updated_at`.
- `photo_data` es un `MEDIUMBLOB` con JPEG binario. No se guarda Base64.
- El cliente comprime antes de subir: máximo 800 px y 200 KB.
- El servidor acepta hasta 1 MB, valida tipo y dimensiones, y calcula SHA-256.
- La API expone `PUT /api/pets/:id/photo`, `GET /api/pets/:id/photo` y `DELETE /api/pets/:id/photo`.
- La descarga usa `ETag` y admite `304 Not Modified`.
- Los listados de mascotas no incluyen `photo_data`; solo metadatos y `photoUrl`.
- Firestore no almacena fotos de mascotas.
- La baja lógica de la mascota conserva la foto. Para quitarla, se usa el endpoint `DELETE`.

### 5.5. Autenticación web y mobile

PataSana usa **dos mecanismos de autenticación**:

- **Web:** JWT emitido por Express.
- **Android:** Firebase ID Token emitido por Firebase Authentication.

La API acepta ambos:

- Web: cookie `access_token` HttpOnly y token CSRF.
- Android: cabecera `Authorization: Bearer <firebase-id-token>`.

El rol y el estado siempre se leen desde MySQL.

**Web:**

- `POST /api/auth/register` crea un cliente web con contraseña bcrypt.
- `POST /api/auth/login` verifica la contraseña y setea cookies.
- El access token dura 15 minutos.
- El hash del token se guarda en `auth_tokens`.
- `POST /api/auth/logout` revoca el token.
- Las escrituras exigen `X-CSRF-Token`.
- No hay refresh token.
- El cambio de contraseña se hace desde el perfil con la contraseña actual y la nueva dos veces.

**Mobile:**

- Android hace login y registro con Firebase Authentication.
- Android envía el Firebase ID Token a la API.
- La API verifica el token con Firebase Admin SDK.
- El perfil se busca por `users.firebase_uid`.
- Si no existe, Android llama `POST /api/auth/register-profile`.
- Firebase administra la sesión mobile. La API no guarda esos tokens.

**Vinculación:** el admin marca `email_verified` en el usuario web. Firebase debe informar `email_verified = true`. Solo entonces `register-profile` vincula ambos métodos.

**Firestore** queda reservado para preferencias y notificaciones. No se duplican usuarios, mascotas, turnos, tratamientos, pagos ni fotos.

La especificación detallada está en `AUTH.md`.

## 6. Modelo de dominio

Las entidades principales y sus relaciones son:

```text
users
  │
  ├── 1:N ── pets
  │             │
  │             ├── 1:N ── appointments ── N:1 ── users (veterinarian)
  │             │               │
  │             │               ├── N:1 ── treatments (opcional)
  │             │               │
  │             │               └── 1:N ── payments
  │             │
  │             └── 1:N ── treatments
  │
  └── registra pagos (registered_by)
```

- Un cliente puede tener muchas mascotas.
- Una mascota puede tener muchos turnos y tratamientos.
- Un veterinario puede atender muchos turnos y ser responsable de muchos tratamientos.
- Un tratamiento puede relacionarse con varios turnos que representan sus sesiones.
- Un turno puede tener uno o varios pagos.
- Un usuario del personal puede registrar muchos pagos.

Los detalles de integridad referencial y restricciones se encuentran en `database.md`.

## 7. Flujos principales de uso

### 7.1. Registro web

1. El usuario envía nombre, apellido, email y contraseña a `POST /api/auth/register`.
2. La API valida los datos.
3. La API hashea la contraseña con bcrypt 12.
4. La API crea el usuario con rol `client` y `email_verified = FALSE`.
5. El usuario inicia sesión con `POST /api/auth/login`.

### 7.1.1. Registro mobile

1. Android crea la cuenta con Firebase Authentication.
2. Android obtiene el Firebase ID Token.
3. Android envía el token y el perfil a `POST /api/auth/register-profile`.
4. La API verifica el token con Firebase Admin.
5. La API crea el perfil MySQL con `firebase_uid` y rol `client`.
6. Si el email ya existe en web, la vinculación exige email verificado en web y en Firebase.

### 7.2. Inicio de sesión web

1. El usuario envía email y contraseña a `POST /api/auth/login`.
2. La API verifica bcrypt.
3. La API firma un JWT de 15 minutos.
4. La API guarda el hash del token en `auth_tokens`.
5. La API setea las cookies `access_token` y `csrf_token`.
6. El navegador envía la cookie en cada request.
7. Las escrituras envían `X-CSRF-Token`.
8. `POST /api/auth/logout` revoca el token.

### 7.2.1. Inicio de sesión mobile

1. Android inicia sesión con Firebase Authentication.
2. Android obtiene el Firebase ID Token.
3. Android envía `Authorization: Bearer <firebase-id-token>`.
4. La API verifica el token con Firebase Admin.
5. La API busca el perfil por `firebase_uid`.
6. La API lee el rol y el estado desde MySQL.
7. La API procesa la solicitud.

### 7.3. Solicitud y atención de un turno

1. El cliente selecciona una de sus mascotas.
2. Consulta fechas y horarios disponibles.
3. Selecciona un horario e informa el motivo.
4. La API valida la disponibilidad y registra el turno.
5. Recepción y veterinario pueden consultar el turno en sus respectivas agendas.
6. El personal autorizado actualiza su estado durante el proceso de atención.
7. Una vez realizada la consulta, el turno puede quedar como `completed` y formar parte del historial clínico.

### 7.4. Registro de un tratamiento

1. El veterinario selecciona una mascota.
2. Registra el tratamiento, sus observaciones, fecha de inicio y cantidad de sesiones.
3. La API guarda el tratamiento.
4. Se crean o asocian turnos para representar las sesiones.
5. El veterinario y el cliente pueden consultar el progreso según sus permisos.
6. El estado del tratamiento se actualiza a medida que avanza o finaliza.

### 7.5. Registro y consulta de pagos

1. Un usuario autorizado del personal selecciona el turno correspondiente.
2. Registra el importe y el medio de pago.
3. La API valida los datos y guarda el pago.
4. El cliente puede consultar sus pagos.
5. El administrador puede consultar los pagos generales y el balance de la clínica.

### 7.6. Carga y consulta de la foto de una mascota

1. El cliente dueño o un administrador selecciona un JPEG.
2. El cliente lo comprime a un máximo de 800 px y 200 KB.
3. El cliente envía `PUT /api/pets/:id/photo`.
4. La API valida ownership, tipo, tamaño, magic bytes y dimensiones.
5. La API calcula SHA-256 y guarda la foto en `pets`.
6. La web o Android consultan `GET /api/pets/:id/photo` con el token.
7. La API responde la imagen con `ETag`; si no cambió, responde `304`.
8. Para quitarla, el dueño o el administrador usan `DELETE /api/pets/:id/photo`.

## 8. Seguridad y permisos

La seguridad no dependerá únicamente de ocultar botones o pantallas en los frontends.

- Los endpoints protegidos exigirán cookie JWT web o Firebase ID Token mobile.
- Para web, el backend verificará firma, emisor, audiencia, expiración y hash del token en `auth_tokens`.
- Para mobile, el backend verificará el Firebase ID Token mediante Firebase Admin SDK.
- El backend consultará el usuario en MySQL y comprobará que esté activo.
- La autorización se resolverá en el backend según el rol almacenado en MySQL.
- El backend verificará la propiedad de los recursos: por ejemplo, un cliente solo podrá acceder a sus mascotas y a la información asociada a ellas.
- La foto de una mascota se protege con el mismo ownership: solo el dueño, el personal autorizado o un admin pueden leerla; solo el dueño o un admin pueden cambiarla.
- No se permitirá que el frontend decida o fuerce su propio rol.
- Las credenciales de Firebase Admin, el secreto JWT y las contraseñas de la base de datos serán secretos del servidor; nunca se incluirán en el código de React ni en la aplicación Android.
- Los tokens web se guardan como hash SHA-256 en `auth_tokens`; no se guarda el JWT crudo.
- La cookie web es `HttpOnly` y las escrituras exigen CSRF.
- Android envía el Firebase ID Token; la API lo verifica con Firebase Admin SDK.
- Las comunicaciones con el backend deberán realizarse mediante HTTPS en entornos desplegados.
- Los errores no deberán exponer contraseñas, tokens ni información sensible.

## 9. Alcance técnico y entregables

El proyecto contempla la construcción e integración de los siguientes componentes:

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Frontend web | React 19 + Vite | Interfaz web y operaciones por rol. |
| Frontend móvil | Android Studio + Java | Aplicación Android nativa y operaciones por rol. |
| Backend | Node.js + Express | API REST, reglas de negocio, validaciones y permisos. |
| Base de datos | MySQL | Persistencia de usuarios de dominio y datos veterinarios. |
| Autenticación web | Express JWT + bcrypt | Registro, login, cookies HttpOnly, CSRF y sesiones en MySQL. |
| Autenticación mobile | Firebase Authentication | Registro, login, credenciales e identidad mobile. |
| Verificación de identidad | Express JWT + Firebase Admin SDK | Validación de JWT web y Firebase ID Tokens mobile. |
| Datos complementarios | Cloud Firestore | Preferencias y notificaciones, si se implementan en el alcance final. |

### Entregables funcionales

- Aplicación web operativa.
- Aplicación móvil Android operativa.
- API REST compartida por ambas aplicaciones.
- Base de datos MySQL con relaciones y restricciones.
- Integración de Firebase Authentication.
- Control de acceso por roles.
- Gestión de mascotas, turnos, tratamientos, historial clínico y pagos.
- Gestión de fotos de mascotas con almacenamiento en MySQL.
- Documentación técnica y funcional necesaria para ejecutar y mantener el proyecto.

## 10. Fuera del alcance inicial

Para mantener acotada la primera versión, no se consideran funcionalidades centrales:

- Teleconsulta o videollamadas entre veterinario y cliente.
- Recetas electrónicas con firma digital.
- Integración con laboratorios externos.
- Integración con sistemas contables o medios de pago externos.
- Comercio electrónico o venta de productos veterinarios.
- Geolocalización y seguimiento de mascotas.
- Almacenamiento externo de imágenes (Firebase Storage, S3, filesystem). Las fotos se guardan en MySQL.
- Multi-sucursal o administración de varias clínicas independientes.

Estas funcionalidades podrían evaluarse como ampliaciones futuras, pero no deben asumirse como requisitos de la primera versión.

## 11. Criterios generales de implementación

- **Una única fuente de datos:** web y Android consumirán la misma API y trabajarán sobre la misma base MySQL.
- **Backend responsable de las reglas:** las validaciones de negocio, autorización y consistencia no dependerán del frontend.
- **Separación de responsabilidades:** Express JWT administra sesiones web; Firebase Auth administra identidad mobile; MySQL administra dominio, roles, fotos y tokens web hasheados; Firestore se reserva para datos complementarios.
- **Interfaces por rol:** cada perfil visualizará las operaciones que tiene permitidas.
- **Contratos consistentes:** ambos clientes utilizarán los mismos endpoints, parámetros y estructuras de respuesta.
- **Manejo de estados:** las operaciones deberán contemplar carga, éxito, errores y resultados vacíos.
- **Idioma:** la interfaz y los mensajes de la aplicación estarán en español.
- **Fechas:** la API utilizará formatos consistentes (preferentemente ISO 8601) y cada cliente los presentará en formato local.
- **Trazabilidad:** las operaciones administrativas relevantes deberán conservar quién las realizó cuando el modelo lo requiera.
- **Commits:** se utilizará Conventional Commits, por ejemplo `feat:`, `fix:`, `refactor:` y `docs:`.

## 12. Documentación relacionada

- `database.md`: documentación del dominio relacional, tablas, atributos, relaciones y restricciones.
- `script.sql`: script SQL para crear la base de datos y las tablas.
- `AUTH.md`: implementación de autenticación web JWT y mobile Firebase.
- `firebase_auth.md`: documentación de Firebase Authentication para Android.
- `api.md`: especificación de la API REST.

Estos documentos complementan este README. Si una decisión técnica cambia, deberán actualizarse de forma consistente.

---

**PataSana — Trabajo Integrador · Instituto Da Vinci**
