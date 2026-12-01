# PataSana — Especificación técnica de la API REST

**Proyecto:** PataSana — Sistema de gestión veterinaria  
**Componente:** Backend / API REST  
**Stack objetivo:** Node.js + Express + MySQL + Firebase Authentication / Admin SDK  
**Repositorio:** `backend_final_pd_difilippo_pinerua_vilca`  
**Versión del documento:** 1.0  
**Fecha:** 29/11/2026  
**Estado:** Especificación e implementación parcial. **Autenticación dual, ABM de mascotas, tratamientos y turnos, y disponibilidad implementados; pagos especificados.**  
**Integrantes:** Marcos Di Filippo · Daniela Piñerua · Gianluca Vilca

> **Regla de lectura:** este documento distingue explícitamente entre hechos verificados en el repositorio, requisitos de las consignas, decisiones adoptadas y propuestas de diseño. Todo lo marcado como “pendiente” no debe presentarse como implementado en la defensa.

> **Actualización de autenticación:** la implementación vigente usa **JWT web con cookie HttpOnly + CSRF** y **Firebase ID Token para Android**. Las secciones de autenticación de este documento están en transición. La especificación implementada está en `AUTH.md`. No usar las secciones Firebase-only de este documento para la web.

---

## Índice de contenidos

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Fuentes, método y estado verificado](#2-fuentes-método-y-estado-verificado)
3. [Alcance de la API](#3-alcance-de-la-api)
4. [Dominio del negocio](#4-dominio-del-negocio)
5. [Reglas de negocio](#5-reglas-de-negocio)
6. [Casos de uso](#6-casos-de-uso)
7. [Arquitectura REST y arquitectura interna](#7-arquitectura-rest-y-arquitectura-interna)
8. [Convenciones HTTP y contrato de comunicación](#8-convenciones-http-y-contrato-de-comunicación)
9. [Seguridad, autenticación y autorización](#9-seguridad-autenticación-y-autorización)
10. [Especificación de endpoints](#10-especificación-de-endpoints)
11. [Validaciones y manejo de errores](#11-validaciones-y-manejo-de-errores)
12. [Persistencia y base de datos](#12-persistencia-y-base-de-datos)
13. [Integraciones y servicios externos](#13-integraciones-y-servicios-externos)
14. [Requisitos no funcionales](#14-requisitos-no-funcionales)
15. [Testing y calidad](#15-testing-y-calidad)
16. [Configuración, ejecución local y operación](#16-configuración-ejecución-local-y-operación)
17. [Matriz de trazabilidad académica](#17-matriz-de-trazabilidad-académica)
18. [Auditoría final de calidad](#18-auditoría-final-de-calidad)
19. [Anexos](#19-anexos)

---

## 1. Resumen ejecutivo

- **PataSana** es un sistema de gestión para una clínica veterinaria con cuatro roles: `client`, `veterinarian`, `receptionist` y `admin`.
- La **API REST** es la única capa con acceso directo a MySQL. La web React y la app Android consumen la misma API.
- La **web** usa un JWT propio de Express con cookie HttpOnly y CSRF. **Android** usa Firebase Authentication con Firebase ID Token. La API acepta ambos.
- Las contraseñas web se guardan hasheadas con bcrypt. Los tokens web se guardan hasheados en `auth_tokens`. Los Firebase ID Tokens mobile no se guardan en MySQL.
- El **dominio relacional** se compone de cinco tablas de negocio: `users`, `pets`, `treatments`, `appointments` y `payments`. Se agrega `auth_tokens` para las sesiones web. El historial clínico no tiene tabla propia: se deriva de turnos completados y tratamientos.
- La **foto de la mascota** se guarda como JPEG binario en `pets` (`photo_data`, `photo_mime`, `photo_size`, `photo_sha256`, `photo_updated_at`). Se sirve por un endpoint binario; Firestore no almacena fotos de mascotas.
- La agenda usa **bloques de 30 minutos**, de 09:00 a 17:30, con `duration_minutes` (30–510, múltiplo de 30) y validación transaccional de solapamientos por veterinario. Los turnos cancelados no bloquean.
- La **disponibilidad** se expone mediante un endpoint específico para que un cliente no necesite ver los turnos de otros clientes.
- La API se organiza en capas: `routes → controllers → services → repositories`, con `domain/` para reglas puras, `validators/` para validación sintáctica y `middlewares/` para autenticación, autorización, CSRF y errores.
- **Estado real del repositorio:** el backend contiene documentación, autenticación dual y ABM de mascotas, tratamientos y turnos implementados, incluida la disponibilidad. Los endpoints de pagos todavía no están implementados.
- **Objetivo académico:** que la especificación permita implementar una API demostrable y defendible, cumpliendo los requisitos de la consigna de Plataformas de Desarrollo y habilitando los flujos que la app Android necesita para la consigna de Aplicaciones Móviles.
- **Límite importante:** `api.md` no reemplaza la app Android ni el frontend migrado. La matriz de trazabilidad marca como pendientes todos los requisitos que dependen de esos clientes.

---

## 2. Fuentes, método y estado verificado

### 2.1. Documentos analizados

| Fuente | Ubicación | Uso en este documento |
|---|---|---|
| README general | `backend/README.md` | Alcance funcional, roles, arquitectura, reglas generales |
| Documentación de base de datos | `backend/database.md` | Tablas, atributos, relaciones, restricciones, `duration_minutes` |
| Documentación de Firebase | `backend/firebase_auth.md` | Registro, login, ID Token, verificación, roles |
| Script SQL canónico | `backend/script.sql` | Esquema físico, CHECKs, índices, consulta de solapamiento, migración |
| Consigna Plataformas de Desarrollo | `consignas/Final.pdf` | API consumible, dos tipos de usuario, access token, separación, entrega |
| Consigna Aplicaciones Móviles | `consignas/26.2-am-final.pdf` | Repo, pantallas, Firebase Auth/Firestore, imágenes, Toasts, extras |
| Web del Parcial 2 | `PARCIAL2_DIFILIPPO_PINERUA_VILCA` | Contratos esperados por los `api.js`, roles, pantallas, mocks |
| App Android anterior | `parcial-1-am-acn4av-difilippo-pinerua-vilca` | Referencia técnica de Firebase Auth, Firestore, Toasts e Intents (otra temática) |

### 2.2. Estado verificado del repositorio

| Elemento | Estado | Evidencia |
|---|---|---|
| `backend/` como repo Git | ✅ | Remote `marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca`, rama `main` |
| Commits del backend | ✅ 6 commits | Auth dual, fotos y ABM de mascotas |
| Código de API | 🟡 Auth + mascotas + tratamientos + turnos | `src/auth`, `src/pets`, `src/treatments`, `src/appointments`; faltan payments |
| `package.json` del backend | ✅ Existe | Dependencias instaladas y `package-lock.json` |
| `.gitignore` del backend | ✅ Existe | Protege `.env`, service accounts y `node_modules` |
| `frontend/` como repo Git | ✅ | Remote `marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca` |
| Código del frontend nuevo | ❌ Solo `README.md` | 1 commit |
| App Android de PataSana | ❌ No existe | No hay repo móvil creado |
| Esquema SQL canónico | ✅ | `backend/script.sql`, con `duration_minutes` y columnas `photo_*` en `pets` |
| Firebase Admin SDK | 🟡 Implementado | `src/config/firebase.js`; requiere credenciales por `.env`. Sin `google-services.json` ni app móvil |
| Usuarios demo en MySQL | ✅ Admin inicial | `admin@patasana.com` en `script.sql`; mobile sin seed |
| Web contra API real | ❌ | `VITE_API_READY=false`; mocks en localStorage |

### 2.3. Cómo se distingue cada tipo de afirmación

- **Verificado:** surge de archivos del repositorio o de las consignas.
- **Requisito:** obligación explícita de una consigna o de la documentación del proyecto.
- **Decisión adoptada:** resolución necesaria para eliminar ambigüedad; se justifica.
- **Propuesta:** mejora recomendada que no estaba cerrada en las fuentes; requiere aprobación o implementación.
- **Pendiente:** no existe código o configuración que lo respalde.

### 2.4. Vacíos detectados que este documento resuelve

1. La web usa JWT de Express; Android usa Firebase. La API acepta ambos.
2. La web llama rutas sin `/api`; la documentación usa `/api`.
3. `duration_minutes` existe en MySQL, pero no en los clientes.
4. La UI ofrece las 17:30 como inicio, aunque el turno debe terminar a las 17:30.
5. El cliente consulta disponibilidad con `GET /veterinarians/:id/availability` y no descarga turnos de otros clientes.
6. Los pagos parciales están modelados, pero no hay endpoint de alta.
7. La autorización por rol y propiedad está implementada en auth, mascotas, tratamientos y turnos; falta en payments.
8. El admin crea usuarios web con contraseña; MySQL guarda el hash bcrypt.
9. Existen dos esquemas SQL incompatibles; se adopta `backend/script.sql`.
10. Firestore no tiene reglas ni colecciones definidas.
11. No hay seed de usuarios demo; el admin se crea en `script.sql`.
12. La app Android no existe. La API ya define la foto binaria en MySQL y los endpoints para servirla.

---

## 3. Alcance de la API

### 3.1. Incluido

- Registro de perfil de cliente posterior al alta en Firebase.
- Consulta y edición del perfil propio.
- Administración de usuarios y roles por parte de `admin`.
- Gestión de mascotas con ownership por cliente.
- Carga, reemplazo y eliminación de una foto JPEG por mascota, almacenada en MySQL.
- Agenda de turnos con duración, disponibilidad y control de solapamientos.
- Gestión de tratamientos y sesiones representadas por turnos.
- Registro de pagos totales y parciales.
- Historial clínico derivado por mascota.
- Reportes y balance para administración.
- Configuración pública no sensible (importe base, horarios, moneda).
- Health check.

### 3.2. Fuera de alcance

- Teleconsulta o videollamadas.
- Recetas electrónicas con firma digital.
- Integración con laboratorios, contabilidad o pasarelas de pago.
- Comercio electrónico o venta de productos.
- Geolocalización o seguimiento de mascotas.
- Multi-sucursal.
- Almacenamiento externo de archivos (filesystem, S3, Firebase Storage). La foto se guarda en MySQL y se sirve por la API.
- Recuperación manual de contraseñas desde la API. Firebase administra credenciales.
- Borrado físico de usuarios o mascotas con historia. Excepciones: el `DELETE` de un tratamiento elimina sus sesiones y pagos, y el `DELETE` de un turno elimina sus pagos, en ambos casos dentro de una transacción.
- Notificaciones push implementadas por el backend. Firestore queda para preferencias/notificaciones complementarias.

### 3.3. Restricciones del entorno de demo

- Sin Docker.
- MySQL local de WAMP + MySQL Workbench.
- Backend en `http://localhost:3000`.
- Web en `http://localhost:5173`.
- Android en emulador con `http://10.0.2.2:3000/api/`.
- Firebase Authentication con email y contraseña.
- Firestore solo para datos complementarios.

---

## 4. Dominio del negocio

### 4.1. Problema y objetivo

La clínica gestiona clientes, mascotas, turnos, tratamientos, historial clínico y pagos en distintos soportes. PataSana centraliza esa información en MySQL y expone una API común para que la web y Android operen sobre la misma fuente de verdad, con reglas de negocio y permisos aplicados en el servidor.

### 4.2. Actores y roles

| Rol | Descripción | Responsabilidades principales |
|---|---|---|
| `client` | Dueño de una o más mascotas | Gestionar sus mascotas, solicitar/cancelar turnos, consultar tratamientos, historial y pagos |
| `veterinarian` | Profesional de la clínica | Consultar agenda y mascotas, atender turnos, registrar observaciones, crear/actualizar tratamientos y sesiones |
| `receptionist` | Personal administrativo | Gestionar agenda y turnos de toda la clínica, consultar clientes y mascotas, registrar pagos |
| `admin` | Administrador | Gestionar usuarios y roles, supervisar turnos, tratamientos, historial y pagos, consultar reportes y balance |

**Regla transversal:** el rol se obtiene de MySQL. Nunca se acepta un rol enviado por el cliente para autorizar una operación.

### 4.3. Entidades de dominio

> Convención: las entidades de dominio se describen con nombres de negocio. La persistencia usa `snake_case`; la API expone `camelCase`.

> **Entidad vs fila vs DTO:** una **entidad de dominio** expresa el concepto y sus reglas (por ejemplo, `Appointment` con su ciclo de vida); una **fila de persistencia** es el registro tal como vive en MySQL (`appointment_date`, `duration_minutes`); un **DTO** es el contrato JSON que viaja entre API y cliente (`appointmentDate`, `durationMinutes`). Los repositorios mapean filas a DTO; los servicios aplican reglas sobre entidades/valores de dominio. No se expone una fila cruda directamente.

#### 4.3.1. `User` — Usuario

**Propósito:** representar a una persona con acceso al sistema y su rol de negocio.  
**Responsabilidad:** vincular la identidad de Firebase con el perfil y los permisos en MySQL.

| Atributo | Tipo de dominio | Obligatorio | Restricción |
|---|---|---|---|
| `id` | entero | Sí | PK, autoincremental |
| `firebaseUid` | string | No | Único, ≤ 128; mobile; interno |
| `passwordHash` | string | No | bcrypt; web; interno |
| `firstName` | string | Sí | 1–100 caracteres |
| `lastName` | string | Sí | 1–100 caracteres |
| `email` | string | Sí | Único, formato válido, ≤ 255 |
| `emailVerified` | boolean | Sí | Default `false` |
| `phone` | string | No | ≤ 30 caracteres |
| `role` | enum | Sí | `client`, `veterinarian`, `receptionist`, `admin` |
| `active` | boolean | Sí | Default `true` |
| `createdAt` | timestamp | Sí | UTC |
| `updatedAt` | timestamp | Sí | UTC |

**Relaciones:** 1:N con `pets` (como dueño), 1:N con `appointments` (como veterinario), 1:N con `treatments` (como responsable), 1:N con `payments` (como registrador).  
**Ciclo de vida:** se crea al registrarse o al ser creado por un admin; se desactiva (`active=false`) cuando deja de operar. No se elimina físicamente si tiene historia.

#### 4.3.2. `Pet` — Mascota

**Propósito:** representar un animal atendido por la clínica y su dueño.

| Atributo | Tipo de dominio | Obligatorio | Restricción |
|---|---|---|---|
| `id` | entero | Sí | PK |
| `ownerId` | entero | Sí | FK `users.id`; el dueño debe ser `client` activo |
| `name` | string | Sí | 1–100 caracteres |
| `species` | enum | Sí | `dog`, `cat`, `bird`, `rodent`, `other` |
| `breed` | string | No | ≤ 100 caracteres |
| `sex` | enum | Sí | `male`, `female`, `unknown` |
| `birthDate` | date | No | No futura |
| `weight` | decimal | No | > 0; `DECIMAL(6,2)` |
| `active` | boolean | Sí | Default `true` |
| `hasPhoto` | boolean | No | Derivado de `photo_sha256 IS NOT NULL` |
| `photoMime` | string | No | `image/jpeg` cuando existe foto |
| `photoSize` | integer | No | 1–1.048.576 bytes |
| `photoSha256` | string | No | SHA-256 hexadecimal de 64 caracteres |
| `photoUpdatedAt` | timestamp | No | UTC; solo cambia al subir o borrar la foto |
| `photoUrl` | string | No | Derivada: `/api/pets/:id/photo?v=<sha256>` |
| `createdAt` | timestamp | Sí | UTC |
| `updatedAt` | timestamp | Sí | UTC |

**Foto:** el binario se guarda en `pets.photo_data` (`MEDIUMBLOB`) y **no** se expone en el DTO. La API devuelve metadatos y una URL de descarga.

**Relaciones:** N:1 con `users`; 1:N con `appointments`; 1:N con `treatments`.  
**Ciclo de vida:** alta, edición y baja lógica. Si tiene turnos o tratamientos, no se elimina físicamente.

#### 4.3.3. `Appointment` — Turno

**Propósito:** representar una reserva de atención veterinaria y, opcionalmente, una sesión de tratamiento.

| Atributo | Tipo de dominio | Obligatorio | Restricción |
|---|---|---|---|
| `id` | entero | Sí | PK |
| `petId` | entero | Sí | FK `pets.id` |
| `veterinarianId` | entero | Sí | FK `users.id`; rol `veterinarian` |
| `treatmentId` | entero | No | FK `treatments.id`; si existe, debe coincidir con mascota y veterinario |
| `appointmentDate` | date | Sí | `YYYY-MM-DD`; hora local de la clínica |
| `appointmentTime` | time | Sí | `HH:mm`; grilla de 30 min |
| `durationMinutes` | entero | Sí | 30–510, múltiplo de 30, default 30 |
| `reason` | string | Sí | 1–255 caracteres |
| `status` | enum | Sí | `pending`, `confirmed`, `completed`, `cancelled` |
| `amount` | decimal | Sí | ≥ 0; `DECIMAL(10,2)` |
| `notes` | text | No | Observaciones clínicas/administrativas |
| `createdAt` | timestamp | Sí | UTC |
| `updatedAt` | timestamp | Sí | UTC |

**Relaciones:** N:1 con `pets`, `users` (veterinario) y `treatments`; 1:N con `payments`.  
**Ciclo de vida:** `pending → confirmed → completed`; `pending/confirmed → cancelled`; `completed` y `cancelled` son terminales.

#### 4.3.4. `Treatment` — Tratamiento

**Propósito:** representar un plan clínico con una cantidad prevista de sesiones.

| Atributo | Tipo de dominio | Obligatorio | Restricción |
|---|---|---|---|
| `id` | entero | Sí | PK |
| `petId` | entero | Sí | FK `pets.id` |
| `veterinarianId` | entero | Sí | FK `users.id`; rol `veterinarian` |
| `name` | string | Sí | 1–150 caracteres |
| `notes` | text | No | Descripción/observaciones |
| `totalSessions` | entero | Sí | > 0 |
| `startDate` | date | Sí | Fecha de inicio |
| `status` | enum | Sí | `active`, `completed`, `cancelled` |
| `createdAt` | timestamp | Sí | UTC |
| `updatedAt` | timestamp | Sí | UTC |

**Relaciones:** N:1 con `pets` y `users`; 1:N con `appointments` (sesiones).  
**Ciclo de vida:** `active → completed`; `DELETE` elimina el tratamiento. `cancelled` queda para registros legacy.

#### 4.3.5. `Payment` — Pago

**Propósito:** registrar un pago total o parcial asociado a un turno.

| Atributo | Tipo de dominio | Obligatorio | Restricción |
|---|---|---|---|
| `id` | entero | Sí | PK |
| `appointmentId` | entero | Sí | FK `appointments.id` |
| `amount` | decimal | Sí | > 0; `DECIMAL(10,2)` |
| `method` | enum | Sí | `cash`, `transfer`, `card` |
| `paymentDate` | datetime | Sí | UTC; default ahora |
| `registeredById` | entero | Sí | FK `users.id`; sale del token |
| `createdAt` | timestamp | Sí | UTC |
| `updatedAt` | timestamp | Sí | UTC |

**Relaciones:** N:1 con `appointments` y `users`.  
**Ciclo de vida:** se crea y no se modifica. Se elimina solo como parte del `DELETE` transaccional de un turno o de un tratamiento. Las correcciones quedan fuera de alcance.

#### 4.3.6. `ClinicalHistory` — Historial clínico (derivado)

No es una tabla. Es una **vista de dominio** construida con:
- turnos `completed` de la mascota;
- tratamientos de la mascota;
- sesiones (turnos) asociadas a esos tratamientos;
- profesional interviniente y observaciones.

#### 4.3.7. `AvailabilitySlot` — Franja disponible (value object)

No se persiste. Representa un horario de inicio candidato para un veterinario en una fecha, con una duración determinada, que no se superpone con turnos no cancelados.

#### 4.3.8. Datos complementarios en Firestore

| Documento/colección | Propósito | Responsable |
|---|---|---|
| `users/{uid}` o `users/{uid}/preferences` | Preferencias de la app (tema, notificaciones, idioma) | Cliente Android/web |
| `notifications/{notificationId}` o subcolección por usuario | Notificaciones complementarias | Cliente/backend futuro |

**Límite:** no se duplican mascotas, turnos, tratamientos ni pagos en Firestore.

### 4.4. Diagrama entidad-relación

```mermaid
erDiagram
    USERS ||--o{ PETS : "es dueño"
    USERS ||--o{ APPOINTMENTS : "atiende como veterinario"
    USERS ||--o{ TREATMENTS : "es responsable"
    USERS ||--o{ PAYMENTS : "registra"
    PETS ||--o{ APPOINTMENTS : "recibe"
    PETS ||--o{ TREATMENTS : "recibe"
    TREATMENTS ||--o{ APPOINTMENTS : "agrupa sesiones"
    APPOINTMENTS ||--o{ PAYMENTS : "tiene"

    USERS {
        bigint id PK
        varchar firebase_uid UK
        varchar email UK
        enum role
        boolean active
    }
    PETS {
        bigint id PK
        bigint owner_id FK
        varchar name
        varchar species
        boolean active
    }
    APPOINTMENTS {
        bigint id PK
        bigint pet_id FK
        bigint veterinarian_id FK
        bigint treatment_id FK
        date appointment_date
        time appointment_time
        smallint duration_minutes
        enum status
        decimal amount
    }
    TREATMENTS {
        bigint id PK
        bigint pet_id FK
        bigint veterinarian_id FK
        int total_sessions
        enum status
    }
    PAYMENTS {
        bigint id PK
        bigint appointment_id FK
        decimal amount
        enum method
        datetime payment_date
        bigint registered_by_id FK
    }
```

### 4.5. Ciclos de vida y transiciones

#### Turno

```mermaid
stateDiagram-v2
    [*] --> pending: Cliente solicita / staff crea
    pending --> confirmed: Recepción, admin o veterinario confirma
    pending --> completed: Veterinario atiende
    confirmed --> completed: Veterinario atiende
    pending --> cancelled: Dueño/staff cancela
    confirmed --> cancelled: Dueño antes del inicio / staff cancela
    completed --> [*]
    cancelled --> [*]
```

#### Tratamiento

```mermaid
stateDiagram-v2
    [*] --> active: Veterinario, recepción o admin crea
    active --> completed: Se completan las sesiones o el profesional lo cierra
    completed --> [*]
```

`DELETE /api/treatments/:id` elimina el tratamiento y sus datos asociados. No usa `status = cancelled`.

#### Usuario y mascota

```mermaid
stateDiagram-v2
    [*] --> active: Alta
    active --> inactive: Baja lógica
    inactive --> active: Reactivación autorizada
```

### 4.6. Glosario

| Término | Significado |
|---|---|
| Turno | Cita de atención veterinaria; puede ser sesión de un tratamiento |
| Sesión | Turno asociado a un tratamiento |
| Disponibilidad | Franja de inicio libre para un veterinario en una fecha |
| Solapamiento | Dos turnos activos del mismo veterinario cuyos intervalos se cruzan |
| Ownership | Pertenencia de un recurso al usuario autenticado |
| Baja lógica | `active=false`; el registro se conserva |
| ID Token | Token JWT firmado por Firebase que identifica al usuario |
| Envelope | Estructura uniforme de respuesta (`success`, `data`, `error`) |
| DTO | Objeto de transferencia de datos entre API y cliente |
| Slot | Bloque de 30 minutos usado por la agenda |

---

## 5. Reglas de negocio

> Cada regla tiene un identificador estable para poder citarla en tests, endpoints y matriz de trazabilidad. Las reglas marcadas con **(P)** son propuestas justificadas que no estaban explícitas en la documentación original.

### 5.1. Identidad, usuarios y roles

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-U01` | `firebase_uid` es único y nullable. | User | No puede existir dos perfiles para la misma identidad mobile. | `409 DUPLICATE_FIREBASE_UID` |
| `RN-U02` | `email` es único. | User | El email se toma del token en el registro; no se confía en el body. | `409 DUPLICATE_EMAIL` |
| `RN-U03` | El registro público crea siempre `client`. | User | Cualquier rol enviado en el body se ignora o se rechaza. | `422 FORBIDDEN_FIELD` |
| `RN-U04` | Solo `admin` crea usuarios o asigna roles privilegiados. | User | `POST /users` y `PATCH /users/:id` con `role` exigen admin. | `403 FORBIDDEN` |
| `RN-U05` | Un usuario inactivo no accede a recursos protegidos. | User | `active=false` produce rechazo aunque el token sea válido. | `403 ACCOUNT_DISABLED` |
| `RN-U06` | No se elimina físicamente un usuario con historia. | User | Se usa `active=false`. | `409 USER_HAS_HISTORY` |
| `RN-U07` | (P) No se puede desactivar ni degradar al último admin activo. | User | Si es el único `admin` activo, la operación se rechaza. | `409 LAST_ADMIN` |
| `RN-U08` | (P) Un admin no puede cambiarse su propio rol. | User | Evita perder acceso accidentalmente. | `409 SELF_ROLE_CHANGE` |
| `RN-U09` | El email no se modifica desde la API. | User | El cambio de email se gestiona en Firebase. | `422 EMAIL_IMMUTABLE` |
| `RN-U10` | Las contraseñas web se guardan con bcrypt; las mobile las administra Firebase. | User | No se guardan contraseñas en texto plano. | — |

### 5.2. Mascotas

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-P01` | Toda mascota tiene un único dueño `client` activo. | Pet, User | Se valida rol y estado del dueño. | `422 INVALID_OWNER` |
| `RN-P02` | Un cliente solo accede a sus propias mascotas y datos asociados. | Pet, Appointment, Treatment, Payment | Ownership por `pet.ownerId`. | `404 NOT_FOUND` / `403 FORBIDDEN` |
| `RN-P03` | El personal accede a mascotas según su rol. | Pet | Vet/receptionist/admin pueden leer; la escritura se limita. | `403 FORBIDDEN` |
| `RN-P04` | Una mascota con turnos o tratamientos no se borra físicamente. | Pet | `DELETE` es baja lógica. | — |
| `RN-P05` | `birthDate`, si existe, no puede ser futura. | Pet | Validación de dominio y backend. | `422 INVALID_BIRTH_DATE` |
| `RN-P06` | `weight`, si existe, debe ser > 0. | Pet | CHECK de MySQL y validación de API. | `422 INVALID_WEIGHT` |
| `RN-P07` | `species` y `sex` pertenecen a enums definidos. | Pet | `dog/cat/bird/rodent/other`; `male/female/unknown`. | `422 INVALID_ENUM` |
| `RN-P08` | (P) No se puede dar de baja una mascota con turnos futuros activos. | Pet, Appointment | Se debe cancelar/reprogramar primero. | `409 PET_HAS_FUTURE_APPOINTMENTS` |
| `RN-F01` | Cada mascota tiene como máximo una foto. | Pet | Una fila en `pets` contiene una sola imagen. | — |
| `RN-F02` | La foto es JPEG binario y pesa como máximo 1 MB. | Pet | `photo_mime='image/jpeg'`; `photo_size` 1–1.048.576. | `413 PHOTO_TOO_LARGE` / `415 UNSUPPORTED_MEDIA_TYPE` |
| `RN-F03` | Solo el dueño o un admin sube, reemplaza o borra la foto. | Pet, User | Ownership o rol admin. | `403 FORBIDDEN` / `404 NOT_FOUND` |
| `RN-F04` | El dueño, veterinario, recepción y admin pueden leer la foto. | Pet, User | Se aplica el mismo alcance que `GET /pets/:id`. | `403 FORBIDDEN` / `404 NOT_FOUND` |
| `RN-F05` | El servidor calcula SHA-256 sobre los bytes de la imagen. | Pet | `photo_sha256` hexadecimal de 64 caracteres. | `422 INVALID_IMAGE` |
| `RN-F06` | Si el hash no cambia, la foto no se reescribe. | Pet | La API responde `200` con los metadatos actuales. | — |
| `RN-F07` | La foto se sirve con `ETag` y admite `304 Not Modified`. | Pet | `ETag` = `photo_sha256`. | — |
| `RN-F08` | Los listados no incluyen `photo_data`. | Pet | Solo `hasPhoto`, `photoSize`, `photoSha256`, `photoUrl`. | — |

### 5.3. Turnos y disponibilidad

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-A01` | Todo turno tiene mascota y veterinario. | Appointment | FKs obligatorias. | `422 VALIDATION_ERROR` |
| `RN-A02` | El veterinario debe existir, estar activo y tener rol `veterinarian`. | User, Appointment | Validación de dominio. | `422 INVALID_VETERINARIAN` |
| `RN-A03` | Estados permitidos: `pending`, `confirmed`, `completed`, `cancelled`. | Appointment | Transiciones de §4.5. | `409 INVALID_STATE_TRANSITION` |
| `RN-A04` | La agenda usa bloques de 30 minutos desde 09:00. | Appointment | `appointmentTime` en `HH:00` o `HH:30`. | `422 INVALID_TIME` |
| `RN-A05` | La duración es 30–510, múltiplo de 30, default 30. | Appointment | CHECK de MySQL y validación. | `422 INVALID_DURATION` |
| `RN-A06` | El turno debe terminar a más tardar 17:30. | Appointment | `inicio + duración ≤ 17:30`. Para 30 min, último inicio 17:00. | `422 OUT_OF_SCHEDULE` |
| `RN-A07` | No puede haber dos turnos activos solapados del mismo veterinario. | Appointment | Intervalos `[inicio, fin)`; se excluyen cancelados. | `409 SLOT_OVERLAP` |
| `RN-A08` | Los turnos cancelados no bloquean. | Appointment | `status <> 'cancelled'` en la consulta. | — |
| `RN-A09` | La validación de solapamiento es transaccional. | Appointment | Bloqueo + consulta + inserción en una transacción. | `409 SLOT_OVERLAP` |
| `RN-A10` | El cliente crea turnos `pending`; recepción, admin y veterinario crean `confirmed`. | Appointment | El estado inicial depende del rol. | `403 FORBIDDEN` |
| `RN-A11` | El cliente no fija importe, estado, notas ni tratamiento. | Appointment | El servidor aplica importe base y estado. | `422 FORBIDDEN_FIELD` |
| `RN-A12` | El cliente solo reserva hoy o futuro; recepción, admin y veterinario pueden registrar fechas pasadas. | Appointment | Fechas históricas para atención ya realizada. | `422 PAST_DATE_NOT_ALLOWED` |
| `RN-A13` | El dueño puede cancelar turnos `pending/confirmed` antes del inicio. | Appointment | Pasado el inicio, solo recepción, admin o veterinario. | `409 CANCELLATION_NOT_ALLOWED` |
| `RN-A14` | `completed` y `cancelled` no se reprograman. | Appointment | Solo `pending/confirmed` admiten cambios de fecha/hora. | `409 INVALID_STATE_TRANSITION` |
| `RN-A15` | (P) No se cancela un turno con pagos registrados. | Appointment, Payment | Requiere un proceso de devolución fuera de alcance. | `409 APPOINTMENT_HAS_PAYMENTS` |
| `RN-A16` | Si un turno tiene `treatmentId`, debe coincidir con la mascota y el veterinario del tratamiento. | Appointment, Treatment | Validación de dominio. | `422 TREATMENT_MISMATCH` |
| `RN-A17` | Un turno de sesión no puede superar `totalSessions` del tratamiento. | Treatment, Appointment | Conteo de sesiones no canceladas. | `409 TREATMENT_SESSIONS_EXCEEDED` |
| `RN-A18` | Completar una sesión no modifica automáticamente el estado del tratamiento. El cierre del tratamiento es una funcionalidad separada. | Treatment, Appointment | Sin automatización en esta versión. | - |
| `RN-A19` | Un turno cancelado no cuenta como sesión ocupada. | Appointment, Treatment | Se excluye del conteo. | — |
| `RN-A20` | El importe base de una consulta se centraliza en configuración. | Appointment | `DEFAULT_CONSULTATION_AMOUNT`, default 10000. | - |
| `RN-A21` | `PUT` reemplaza todo el turno; `PATCH` modifica parcialmente. | Appointment | PUT solo para recepción/admin; PATCH para los cuatro roles con campos restringidos. | `422 VALIDATION_ERROR` |
| `RN-A22` | `DELETE` elimina físicamente el turno y sus pagos en una transacción. | Appointment, Payment | Borrado en orden: pagos y turno. | - |
| `RN-A23` | Veterinario, recepción y admin pueden enviar `notes`; el cliente no. | Appointment, User | Validación por rol. | `422 FORBIDDEN_FIELD` |
| `RN-A24` | El cliente no puede reservar horarios pasados; staff y veterinario sí, con estado `confirmed`. | Appointment | Validación con hora de la clínica. | `422 PAST_DATE_NOT_ALLOWED` |

### 5.4. Tratamientos

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-T01` | Un tratamiento pertenece a una mascota y a un veterinario responsable. | Treatment | FKs y validación de rol. | `422 VALIDATION_ERROR` |
| `RN-T02` | `totalSessions` debe ser > 0. | Treatment | CHECK y validación. | `422 INVALID_TOTAL_SESSIONS` |
| `RN-T03` | Estados: `active`, `completed`, `cancelled`. | Treatment | `PUT` usa `active/completed`; `DELETE` elimina. | `409 INVALID_STATE_TRANSITION` |
| `RN-T04` | Veterinario, recepción y admin pueden crear, editar y eliminar. El veterinario solo los propios; recepción y admin, todos. | Treatment, User | Autorización por rol y ownership. | `403 FORBIDDEN` / `404` |
| `RN-T05` | (P) Eliminar un tratamiento elimina todas sus sesiones y todos sus pagos en una transacción. | Treatment, Appointment, Payment | Borrado físico en orden: pagos, turnos, tratamiento. | — |
| `RN-T06` | `totalSessions` no puede ser menor que las sesiones ya agendadas/completadas. | Treatment, Appointment | Validación antes de actualizar. | `409 TOTAL_SESSIONS_TOO_LOW` |
| `RN-T07` | Las sesiones concretas son turnos con `treatmentId`; no hay tabla `sessions`. | Treatment, Appointment | Modelo documentado. | — |
| `RN-T08` | El creador debe ser un veterinario activo. El veterinario se fuerza a sí mismo; recepción/admin deben indicar `veterinarianId`. | Treatment, User | Validación de rol del profesional. | `422 INVALID_VETERINARIAN` |
| `RN-T09` | El admin y la recepción pueden operar todos los tratamientos; el veterinario, solo los suyos. | Treatment, User | Ownership por `veterinarian_id`. | `403` / `404` |

### 5.5. Pagos

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-PY01` | Cada pago pertenece a un turno. | Payment, Appointment | FK obligatoria. | `422 VALIDATION_ERROR` |
| `RN-PY02` | `amount > 0`, con dos decimales. | Payment | CHECK y validación. | `422 INVALID_AMOUNT` |
| `RN-PY03` | Métodos: `cash`, `transfer`, `card`. | Payment | Enum. | `422 INVALID_METHOD` |
| `RN-PY04` | Solo `receptionist` y `admin` registran pagos. | Payment | Autorización por rol. | `403 FORBIDDEN` |
| `RN-PY05` | `registeredById` sale del token, no del body. | Payment, User | Trazabilidad. | — |
| `RN-PY06` | La suma de pagos no supera `appointments.amount`. | Payment, Appointment | Validación transaccional. | `409 PAYMENT_EXCEEDS_BALANCE` |
| `RN-PY07` | (P) No se registran pagos sobre turnos cancelados. | Payment, Appointment | Coherencia financiera. | `409 APPOINTMENT_CANCELLED` |
| `RN-PY08` | Un turno puede tener varios pagos parciales. | Payment | 1:N. | — |
| `RN-PY09` | El saldo es `amount - SUM(payments.amount)`. | Appointment, Payment | Cálculo en SQL. | — |
| `RN-PY10` | No se modifican pagos en esta versión. Se eliminan solo al borrar un turno o un tratamiento. | Payment | Excepciones de los `DELETE` de turno y tratamiento. | `405 METHOD_NOT_ALLOWED` |

### 5.6. Historial clínico

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-H01` | El historial no se almacena como tabla independiente. | Appointment, Treatment | Se deriva. | — |
| `RN-H02` | Se construye con turnos `completed` y tratamientos de la mascota. | Appointment, Treatment | Consulta por `petId`. | — |
| `RN-H03` | El cliente solo ve el historial de sus mascotas. | Pet, Appointment, Treatment | Ownership. | `404 NOT_FOUND` |
| `RN-H04` | El veterinario y el admin pueden consultar historiales. | Appointment, Treatment | Autorización por rol. | `403 FORBIDDEN` |
| `RN-H05` | La recepción no accede al historial clínico. | — | Fuera de su alcance funcional. | `403 FORBIDDEN` |

### 5.7. Seguridad y datos

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-S01` | Todo endpoint protegido exige JWT web o Firebase ID Token mobile. | — | Cookie `access_token` o `Authorization: Bearer`. | `401 UNAUTHORIZED` |
| `RN-S02` | La API verifica firma, emisor, audiencia y expiración. | — | Express JWT o Firebase Admin SDK. | `401 INVALID_TOKEN` |
| `RN-S03` | El usuario web se busca por `id`; el mobile por `firebase_uid`. | User | Si no existe, no se autoriza. | `404 PROFILE_NOT_FOUND` |
| `RN-S04` | El rol y el estado salen de MySQL. | User | No se confía en claims ni en el body. | `403` |
| `RN-S05` | El ownership se valida en el servicio. | — | No alcanza con ocultar botones. | `404/403` |
| `RN-S06` | Los secretos viven en variables de entorno fuera de Git. | — | `.env`, service account. | — |
| `RN-S07` | Los errores no exponen stack, SQL, tokens ni contraseñas. | — | Middleware central. | — |
| `RN-S08` | Las consultas SQL usan parámetros, nunca concatenación. | — | `mysql2` prepared statements. | — |
| `RN-S09` | Las fechas de turno son hora local de la clínica; los timestamps son UTC. | — | Evita ambigüedad. | — |
| `RN-S10` | El dinero se opera con DECIMAL; no se suman montos con floats en JS. | — | SQL/Decimal. | — |

---

## 6. Casos de uso

### 6.1. Catálogo

| ID | Caso de uso | Actor principal | Endpoints |
|---|---|---|---|
| `CU-01` | Registro de cliente | Cliente | `POST /auth/register-profile` |
| `CU-02` | Inicio de sesión y perfil | Todos | Firebase client + `GET /auth/me` |
| `CU-03` | Alta de usuario privilegiado | Admin | `POST /users` |
| `CU-04` | Gestión de mascotas | Cliente / staff | `/pets` |
| `CU-05` | Consulta de disponibilidad y solicitud de turno | Cliente | `/veterinarians/:id/availability`, `POST /appointments` |
| `CU-06` | Creación/confirmación de turno desde recepción | Recepcionista | `/appointments` |
| `CU-07` | Atención y cierre de turno | Veterinario | `PATCH /appointments/:id` |
| `CU-08` | Creación de tratamiento | Veterinario / recepción / admin | `POST /treatments` |
| `CU-09` | Eliminación de tratamiento | Veterinario / recepción / admin | `DELETE /treatments/:id` |
| `CU-10` | Registro de pago parcial | Recepcionista / admin | `POST /payments` |
| `CU-11` | Consulta de historial y pagos | Cliente | `/pets/:id/history`, `/payments` |
| `CU-12` | Reportes y balance | Admin | `/reports/summary` |
| `CU-13` | Desactivación de usuario/mascota | Admin / dueño | `PATCH /users/:id`, `DELETE /pets/:id` |
| `CU-14` | Consulta de agenda | Vet / recepción / admin | `GET /appointments` |
| `CU-15` | Gestión de foto de mascota | Cliente / admin | `PUT/GET/DELETE /pets/:id/photo` |

### 6.2. `CU-01` — Registro de cliente

**Actor:** persona que creó su cuenta en Firebase.  
**Objetivo:** crear el perfil de dominio en MySQL con rol `client`.  
**Precondiciones:** cuenta de Firebase creada; ID Token vigente.  
**Flujo principal:**
1. El cliente ejecuta `createUserWithEmailAndPassword` en Firebase.
2. Obtiene el ID Token con `getIdToken()`.
3. Envía `POST /api/auth/register-profile` con nombres, apellido y teléfono.
4. La API verifica el token y obtiene `uid` y `email`.
5. Si no existe perfil, inserta `users` con rol `client` y `active=true`.
6. Devuelve el perfil creado.
**Alternativos:** si el perfil ya existe, devuelve `200` con el perfil existente (idempotencia).  
**Excepciones:** token inválido (`401`); email ya vinculado a otro UID (`409`); datos inválidos (`422`); MySQL/Firebase caído (`503`).  
**Postcondiciones:** existe un perfil `client` vinculado al UID.  
**Endpoints:** `POST /api/auth/register-profile`.

### 6.3. `CU-02` — Inicio de sesión y perfil

**Actor:** cualquier usuario registrado.  
**Objetivo:** autenticarse y obtener rol/estado.  
**Precondiciones:** cuenta Firebase y perfil MySQL.  
**Flujo principal:**
1. El cliente ejecuta `signInWithEmailAndPassword`.
2. Firebase devuelve la sesión y el cliente obtiene el ID Token.
3. El cliente llama `GET /api/auth/me` con `Authorization: Bearer`.
4. La API verifica el token, busca el usuario por `firebase_uid` y valida `active`.
5. Devuelve perfil y rol.
**Alternativos:** si no hay perfil, `404 PROFILE_NOT_FOUND`; el cliente puede llamar a `register-profile`.  
**Excepciones:** token expirado (`401 TOKEN_EXPIRED`); usuario inactivo (`403 ACCOUNT_DISABLED`).  
**Postcondiciones:** el cliente conoce el rol y puede navegar.  
**Endpoints:** Firebase client SDK + `GET /api/auth/me`.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant F as Firebase Auth
    participant A as API
    participant D as MySQL

    C->>F: signInWithEmailAndPassword
    F-->>C: UserCredential + ID Token
    C->>A: GET /api/auth/me (Bearer)
    A->>F: verifyIdToken(token)
    F-->>A: uid, email
    A->>D: SELECT * FROM users WHERE firebase_uid = ?
    D-->>A: perfil, role, active
    alt activo
        A-->>C: 200 { user }
    else inactivo
        A-->>C: 403 ACCOUNT_DISABLED
    end
```

### 6.4. `CU-05` — Disponibilidad y solicitud de turno

**Actor:** cliente.  
**Objetivo:** reservar un turno para su mascota con un veterinario.  
**Precondiciones:** cliente autenticado, mascota propia activa, veterinario activo.  
**Flujo principal:**
1. El cliente consulta `GET /api/veterinarians` para elegir profesional.
2. Consulta `GET /api/veterinarians/:id/availability?date=2026-12-02&durationMinutes=30`.
3. La API devuelve horarios libres y franjas ocupadas sin datos de otros clientes.
4. El cliente envía `POST /api/appointments` con mascota, veterinario, fecha, hora, motivo y duración.
5. La API valida ownership, reglas y disponibilidad.
6. Dentro de una transacción, bloquea al veterinario, verifica solapamiento e inserta el turno `pending`.
7. Devuelve `201` con el turno.
**Alternativos:** si el slot se ocupó entre la consulta y el POST, `409 SLOT_OVERLAP`; el cliente refresca disponibilidad.  
**Excepciones:** mascota ajena (`404`); veterinario inválido (`422`); fecha pasada (`422`); duración inválida (`422`); sin perfil (`404`).  
**Postcondiciones:** turno `pending` visible para el cliente, recepción y veterinario.  
**Endpoints:** `/veterinarians`, `/veterinarians/:id/availability`, `POST /appointments`.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant D as MySQL

    C->>A: GET /veterinarians/2/availability?date=2026-12-02&durationMinutes=30
    A->>D: SELECT turnos no cancelados del vet/fecha
    D-->>A: intervalos ocupados
    A-->>C: slots libres
    C->>A: POST /appointments
    A->>D: BEGIN
    A->>D: SELECT id FROM users WHERE id=? FOR UPDATE
    A->>D: SELECT ... solapamientos
    alt hay solapamiento
        A->>D: ROLLBACK
        A-->>C: 409 SLOT_OVERLAP
    else libre
        A->>D: INSERT appointments
        A->>D: COMMIT
        A-->>C: 201 turno
    end
```

### 6.5. `CU-07` — Atención y cierre de turno

**Actor:** veterinario asignado.  
**Objetivo:** marcar el turno como realizado y registrar observaciones.  
**Precondiciones:** turno `pending/confirmed` del veterinario.  
**Flujo principal:**
1. El veterinario consulta su agenda (`GET /appointments?from=&to=`).
2. Abre el detalle (`GET /appointments/:id`).
3. Envía `PATCH /appointments/:id` con `status: "completed"` y `notes`.
4. La API valida ownership, estado y notas.
5. Devuelve el turno actualizado.
**Excepciones:** turno ajeno (`403`); estado inválido (`409`); notas faltantes (`422`).  
**Postcondiciones:** turno en historial. El tratamiento no se cierra automáticamente.  
**Endpoints:** `PATCH /api/appointments/:id`.

### 6.6. `CU-08` — Creación de tratamiento

**Actor:** veterinario, recepción o admin.  
**Objetivo:** crear un tratamiento.  
**Precondiciones:** mascota activa; veterinario activo.  
**Flujo principal:**
1. El veterinario crea el tratamiento para sí mismo.
2. Recepción o admin crean el tratamiento e indican `veterinarianId`.
3. La API valida mascota, veterinario, nombre, total de sesiones y fecha.
4. La API crea el tratamiento con `status='active'`.
5. Las sesiones se crean después con `POST /appointments` incluyendo `treatmentId`.
**Alternativos:** si se alcanzó el total de sesiones, `409 TREATMENT_SESSIONS_EXCEEDED`.  
**Excepciones:** veterinario inactivo (`422`); mascota inactiva (`422`); rol no autorizado (`403`).  
**Postcondiciones:** tratamiento `active`.  
**Endpoints:** `POST /treatments`. Las sesiones se crean luego con `POST /appointments`; no se expone `GET /treatments/:id/sessions` en esta fase.

### 6.7. `CU-10` — Pago parcial

**Actor:** recepción o admin.  
**Objetivo:** registrar un pago total o parcial de un turno.  
**Precondiciones:** turno existente, no cancelado, con saldo.  
**Flujo principal:**
1. La recepción consulta el turno y su saldo (`GET /appointments/:id`).
2. Envía `POST /payments` con turno, importe y método.
3. La API valida rol, turno, importe y método.
4. En una transacción, bloquea el turno, suma pagos existentes y verifica que no supere el importe.
5. Inserta el pago con `registeredById` del token.
6. Devuelve `201` con el pago.
**Alternativos:** si el importe supera el saldo, `409 PAYMENT_EXCEEDS_BALANCE`.  
**Excepciones:** turno cancelado (`409`); turno ajeno (`403`); importe inválido (`422`).  
**Postcondiciones:** saldo actualizado; el cliente puede consultar el pago.  
**Endpoints:** `GET /appointments/:id`, `POST /payments`.

```mermaid
sequenceDiagram
    participant R as Recepción
    participant A as API
    participant D as MySQL

    R->>A: POST /payments { appointmentId, amount, method }
    A->>D: BEGIN
    A->>D: SELECT amount, status FROM appointments WHERE id=? FOR UPDATE
    A->>D: SELECT COALESCE(SUM(amount),0) FROM payments WHERE appointment_id=?
    alt suma + nuevo > amount
        A->>D: ROLLBACK
        A-->>R: 409 PAYMENT_EXCEEDS_BALANCE
    else válido
        A->>D: INSERT payments
        A->>D: COMMIT
        A-->>R: 201 pago
    end
```

### 6.8. Casos de uso secundarios

| ID | Actor | Objetivo | Precondiciones | Flujo principal | Excepciones | Postcondiciones | Endpoints |
|---|---|---|---|---|---|---|---|
| `CU-03` | Admin | Crear usuario privilegiado | Admin autenticado; email libre | Crea Firebase user → inserta MySQL → si falla, compensa | Email duplicado, Firebase caído | Usuario operativo | `POST /users` |
| `CU-04` | Cliente / admin | Gestionar mascotas | Usuario activo; ownership | Lista, crea, edita o da de baja lógica | Mascota ajena, turnos futuros | Mascota actualizada/inactiva | `/pets` |
| `CU-06` | Recepción | Crear/confirmar turno | Turno no solapado | Elige cliente/mascota/vet/fecha; crea `confirmed` | Solapamiento, fecha inválida | Turno visible en agenda | `POST /appointments` |
| `CU-09` | Vet / recepción / admin | Eliminar tratamiento | Tratamiento existente y en alcance | `DELETE /treatments/:id`; borra pagos, sesiones y tratamiento en transacción | Error de DB | Tratamiento y datos asociados eliminados | `DELETE /treatments/:id` |
| `CU-11` | Cliente | Consultar historial y pagos | Ownership | Consulta `history` y `payments` de sus mascotas | Mascota ajena | Vista de solo lectura | `/pets/:id/history`, `/payments` |
| `CU-12` | Admin | Consultar métricas y balance | Admin autenticado | Consulta resumen por rango | Rango inválido | Dashboard actualizado | `/reports/summary` |
| `CU-13` | Admin / dueño | Desactivar usuario/mascota | Recurso existente | `PATCH active=false` o `DELETE` lógico | Último admin, turnos futuros | Recurso inactivo, historia conservada | `PATCH /users/:id`, `DELETE /pets/:id` |
| `CU-14` | Vet / recepción / admin | Consultar agenda | Usuario activo | Filtra por fecha, estado y veterinario | Sin resultados | Lista de turnos | `GET /appointments` |
| `CU-15` | Cliente dueño / admin | Gestionar foto de mascota | Mascota en alcance | Sube, consulta o borra la foto | Foto inválida, rol insuficiente | Foto disponible/no disponible | `PUT/GET/DELETE /pets/:id/photo` |

### 6.9. `CU-15` — Gestión de foto de mascota

**Actor:** cliente dueño o admin.  
**Objetivo:** subir, reemplazar, consultar o borrar la foto de una mascota.  
**Precondiciones:** mascota existente; usuario autenticado y en alcance.  
**Flujo principal (subida):**
1. El cliente selecciona un JPEG.
2. El cliente lo comprime a un máximo de 800 px y 200 KB.
3. Envía `PUT /api/pets/:id/photo` como `multipart/form-data`.
4. La API valida ownership, tipo, tamaño y dimensiones.
5. La API calcula SHA-256 sobre el binario.
6. La API actualiza las columnas `photo_*` de `pets`.
7. La API devuelve los metadatos y la URL de descarga.

**Alternativos:** si el hash no cambió, responde `200` sin reescribir; si el cliente envía `If-None-Match`, la descarga responde `304`.  
**Excepciones:** `413 PHOTO_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `422 INVALID_IMAGE`, `403 FORBIDDEN`, `404 NOT_FOUND`.  
**Postcondiciones:** la foto queda disponible para web y Android; Firestore no cambia.  
**Endpoints:** `PUT /api/pets/:id/photo`, `GET /api/pets/:id/photo`, `DELETE /api/pets/:id/photo`.

---

## 7. Arquitectura REST y arquitectura interna

### 7.1. Principios REST aplicados

| Principio | Aplicación en PataSana |
|---|---|
| Cliente-servidor | React y Android son clientes; la API concentra reglas y acceso a MySQL |
| Stateless | Cada request lleva su Bearer token; el servidor no guarda sesión entre requests |
| Interfaz uniforme | Recursos en plural, métodos HTTP estándar, JSON, códigos HTTP coherentes |
| Recursos y colecciones | `/pets`, `/appointments`, `/treatments`, `/payments`, `/users` |
| Identificadores | IDs numéricos en la URL (`/pets/:id`) |
| Representación | JSON con `camelCase`; fechas ISO; montos con dos decimales. La foto binaria es la excepción: se sirve como `image/jpeg` |
| Cache | Los JSON no se cachean; `GET /pets/:id/photo` usa `ETag` y `Cache-Control: private` |
| Jerarquía | Subrecursos justificados: `/pets/:id/photo`, `/pets/:id/history`, `/veterinarians/:id/availability` |
| Acciones | Se evitan endpoints de acción: cancelar es `PATCH status`; la foto se reemplaza con `PUT` |
| Versionado | Se usa `/api` sin versión por alcance académico y por la base Android ya decidida. Si se requiere, se adopta `/api/v1` con política de deprecación. |

**Justificación de `/api` sin versión:** el equipo ya fijó `http://10.0.2.2:3000/api/` para Android y la documentación usa `/api`. Introducir `/api/v1` obligaría a cambiar ambos clientes sin un beneficio académico concreto. El versionado se documenta como evolución futura, no como requisito de esta entrega.

### 7.2. Capas y responsabilidades

| Capa | Responsabilidad | Qué NO debe hacer |
|---|---|---|
| `routes/` | Declarar path, método, middlewares y controller | Lógica de negocio o SQL |
| `controllers/` | Traducir HTTP ↔ servicio: leer `req`, llamar al servicio, elegir status y respuesta | Reglas de dominio, transacciones o consultas SQL |
| `services/` | Casos de uso, autorización de ownership, transacciones, coordinación de repositorios y reglas | Formatear HTTP o construir SQL crudo |
| `repositories/` | SQL parametrizado, mapeo fila → DTO, paginación y filtros | Reglas de negocio o respuestas HTTP |
| `domain/` | Reglas puras: solapamiento, horarios, transiciones, saldo, errores de dominio | Depender de Express, MySQL o Firebase |
| `validators/` | Esquemas de entrada (tipos, formatos, longitudes, enums) | Consultar la base o decidir permisos |
| `middlewares/` | Autenticación, autorización por rol, CSRF, validación, request ID y errores | Lógica de un recurso específico |
| `config/` | Variables de entorno, pool MySQL, Firebase Admin, constantes | Lógica de negocio |
| `utils/` | Fechas, dinero, paginación, mapeos auxiliares | Acceso a datos |

**Principio de dependencia:** `routes → controllers → services → repositories`. `services` puede usar `domain`, `validators` no conoce `services`, `domain` no conoce a nadie. Los repositorios no se llaman entre sí.

### 7.3. Ciclo de vida de una request

```mermaid
flowchart LR
    A[Request HTTP] --> B[requestId + logging]
    B --> C[CORS / Helmet / body limit]
    C --> E[authenticate]
    E --> F[authorize por rol]
    F --> G[validate params/query/body]
    G --> H[controller]
    H --> I[service]
    I --> J[domain rules]
    I --> K[repository]
    K --> L[(MySQL)]
    I --> M[transacción / commit]
    H --> N[response envelope]
    N --> O[error handler si falla]
```

### 7.4. Estructura de carpetas propuesta

```text
backend/
├── api.md
├── README.md
├── AUTH.md
├── database.md
├── firebase_auth.md
├── script.sql
├── .env.example
├── .gitignore
├── package.json
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── env.js
│   │   ├── db.js
│   │   ├── firebase.js
│   │   └── constants.js
│   ├── routes/
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   ├── users.routes.js
│   │   ├── veterinarians.routes.js
│   │   ├── pets.routes.js
│   │   ├── appointments.routes.js
│   │   ├── treatments.routes.js
│   │   ├── payments.routes.js
│   │   ├── reports.routes.js
│   │   ├── config.routes.js
│   │   └── health.routes.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── users.controller.js
│   │   ├── veterinarians.controller.js
│   │   ├── pets.controller.js
│   │   ├── appointments.controller.js
│   │   ├── treatments.controller.js
│   │   ├── payments.controller.js
│   │   ├── reports.controller.js
│   │   ├── config.controller.js
│   │   └── health.controller.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── users.service.js
│   │   ├── veterinarians.service.js
│   │   ├── pets.service.js
│   │   ├── appointments.service.js
│   │   ├── availability.service.js
│   │   ├── treatments.service.js
│   │   ├── payments.service.js
│   │   ├── reports.service.js
│   │   └── config.service.js
│   ├── repositories/
│   │   ├── users.repository.js
│   │   ├── pets.repository.js
│   │   ├── appointments.repository.js
│   │   ├── treatments.repository.js
│   │   ├── payments.repository.js
│   │   └── reports.repository.js
│   ├── domain/
│   │   ├── errors.js
│   │   ├── rules/
│   │   │   ├── appointment.rules.js
│   │   │   ├── treatment.rules.js
│   │   │   ├── payment.rules.js
│   │   │   ├── photo.rules.js
│   │   │   └── pet.rules.js
│   │   └── dto/
│   │       ├── user.dto.js
│   │       ├── pet.dto.js
│   │       ├── appointment.dto.js
│   │       ├── treatment.dto.js
│   │       └── payment.dto.js
│   ├── validators/
│   │   ├── auth.validators.js
│   │   ├── users.validators.js
│   │   ├── pets.validators.js
│   │   ├── appointments.validators.js
│   │   ├── treatments.validators.js
│   │   ├── payments.validators.js
│   │   └── common.validators.js
│   ├── middlewares/
│   │   ├── authenticate.js
│   │   ├── authorize.js
│   │   ├── validate.js
│   │   ├── error-handler.js
│   │   ├── not-found.js
│   │   ├── request-id.js
│   │   └── upload.js
│   └── utils/
│       ├── dates.js
│       ├── image.js
│       ├── money.js
│       ├── pagination.js
│       └── response.js
├── db/
│   └── migrations/
│       └── 001_init.sql
├── scripts/
│   ├── db-setup.js
│   └── seed-demo.js
└── tests/
    ├── unit/
    ├── integration/
    └── helpers/
```

**No se usa ORM** (Sequelize, Prisma, TypeORM): el proyecto es académico y necesita demostrar SQL, transacciones, CHECKs e índices. `mysql2/promise` con consultas parametrizadas es suficiente y transparente.

**No se usa TypeScript:** el frontend ya es JavaScript y el equipo no lo adoptó. La validación con Zod y JSDoc cubre el contrato sin cambiar el stack.

**Express 5:** se adopta porque propaga rechazos de promesas al error handler y evita un wrapper manual. Si el equipo prefiere Express 4, debe agregar `asyncHandler` a todos los controllers.

### 7.5. Mapa de módulos

| Módulo | Servicio | Repositorio | Responsabilidad |
|---|---|---|---|
| Auth | `auth.service` | `users.repository` | Registro de perfil, identidad, perfil propio |
| Users | `users.service` | `users.repository` | CRUD administrativo, roles, activación, reset |
| Veterinarians | `veterinarians.service` | `users.repository` | Proyección mínima y disponibilidad |
| Pets | `pets.service` | `pets.repository` | Ownership, CRUD, baja lógica, historial y foto binaria |
| Appointments | `appointments.service` | `appointments.repository` | Agenda, estados, solapamiento, sesiones |
| Availability | `availability.service` | `appointments.repository` | Cálculo de slots libres |
| Treatments | `treatments.service` | `treatments.repository` | Plan, progreso y eliminación transaccional |
| Payments | `payments.service` | `payments.repository` | Pagos parciales y saldo |
| Reports | `reports.service` | `reports.repository` | Métricas y balance |
| Config | `config.service` | — | Constantes públicas |
| Health | `health.service` | — | DB y Firebase |

### 7.6. Reglas de diseño para evitar duplicación

1. La lógica de solapamiento vive en `domain/rules/appointment.rules.js` y se usa tanto en `POST` como en `PATCH` y en disponibilidad.
2. La lógica de transición de estados vive en `domain/rules/appointment.rules.js` y `treatment.rules.js`.
3. El cálculo de saldo se hace en SQL (`reports.repository`/`payments.repository`) y se reutiliza en el detalle del turno.
4. La autorización por rol se declara en rutas con `authorize(...roles)`; el ownership se valida en el servicio porque requiere consultar el recurso.
5. Los DTO se construyen en una sola función por entidad (`toUserDto`, `toPetDto`, etc.) para que todos los endpoints devuelvan la misma forma.
6. Los errores de dominio se lanzan como `AppError` con `code` estable; los controladores no inventan mensajes.

---

## 8. Convenciones HTTP y contrato de comunicación

### 8.1. Base URL y headers

- Base: `http://localhost:3000/api` (demo local).
- Android emulador: `http://10.0.2.2:3000/api/`.
- `Content-Type: application/json; charset=utf-8` en requests con body.
- `Content-Type: multipart/form-data` en `PUT /pets/:id/photo`.
- `Accept: application/json`; `Accept: image/jpeg` en la descarga de foto.
- `Authorization: Bearer <firebase-id-token>` en endpoints protegidos.
- `X-Request-Id` se devuelve en todas las respuestas; si el cliente lo envía, se respeta un valor válido.
- No se usan cookies de sesión. No se usa `withCredentials`.

### 8.2. Envelope de éxito

Recurso único:

```json
{
  "success": true,
  "data": {
    "id": 12,
    "name": "Luna"
  }
}
```

Lista paginada:

```json
{
  "success": true,
  "data": [
    { "id": 12, "name": "Luna" }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

Creación:

```json
{
  "success": true,
  "data": { "id": 13 }
}
```

Con `201 Created` y header `Location: /api/pets/13`.

Eliminación lógica: `204 No Content`, sin body.

**Excepción binaria:** `GET /api/pets/:id/photo` no usa el envelope JSON. Responde `image/jpeg` con `ETag`. Sus errores (`401`, `403`, `404`, `500`) sí usan el envelope JSON de error.

### 8.3. Envelope de error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Los datos proporcionados no son válidos.",
    "details": [
      {
        "field": "email",
        "message": "El formato del correo electrónico es inválido."
      }
    ],
    "requestId": "0f8fad5b-d9cb-469f-a165-70867728950e"
  }
}
```

`details` es opcional; `requestId` siempre está para correlacionar logs.

### 8.4. Códigos de estado HTTP

| Código | Uso | Ejemplo |
|---|---|---|
| `200 OK` | GET/PATCH/PUT exitoso con body | Perfil actualizado; foto reemplazada |
| `201 Created` | POST o PUT que crea recurso | Turno creado; primera foto subida |
| `204 No Content` | DELETE lógico o acción sin body | Mascota desactivada; foto eliminada |
| `304 Not Modified` | La foto no cambió (`If-None-Match`) | `GET /pets/:id/photo` |
| `400 Bad Request` | JSON malformado, path param no numérico, query con tipo inválido | `id=abc` |
| `401 Unauthorized` | Token ausente, inválido o expirado | Sin `Authorization` |
| `403 Forbidden` | Rol insuficiente, cuenta desactivada, operación no permitida | Cliente intenta listar usuarios |
| `404 Not Found` | Recurso inexistente o fuera del alcance del usuario | Mascota de otro cliente |
| `409 Conflict` | Solapamiento, duplicado, transición inválida, pago excedido, concurrencia | Slot ocupado |
| `413 Payload Too Large` | La foto supera 1 MB | `PUT /pets/:id/photo` |
| `415 Unsupported Media Type` | La foto no es JPEG | Archivo PNG/SVG/GIF |
| `422 Unprocessable Content` | Body bien formado pero inválido semánticamente | Duración no múltiplo de 30; imagen corrupta |
| `500 Internal Server Error` | Error inesperado | Fallo no controlado |
| `503 Service Unavailable` | MySQL o Firebase no disponible | Health check falla |

**Criterio 400 vs 422:** 400 es un problema de forma (JSON roto, tipo incorrecto, path param inválido); 422 es un problema de regla/valor (duración 25, fecha pasada, email con formato inválido).  
**Criterio 403 vs 404:** 403 cuando el recurso existe y el rol no permite la operación; 404 cuando el recurso está fuera del alcance del usuario para no revelar su existencia (por ejemplo, mascota de otro cliente).

### 8.5. Paginación, filtrado, ordenamiento y búsqueda

Parámetros comunes:

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `page` | entero | `1` | ≥ 1 |
| `limit` | entero | `20` | 1–100 |
| `sort` | string | según recurso | Campo permitido por endpoint |
| `order` | enum | `desc` | `asc` o `desc` |
| `search` | string | — | ≤ 100 caracteres; búsqueda parcial |
| `from` | date | — | `YYYY-MM-DD` |
| `to` | date | — | `YYYY-MM-DD`, ≥ `from` |

Respuesta: `meta.page`, `meta.limit`, `meta.total`, `meta.totalPages`. El `total` se obtiene con `COUNT(*)` sobre la misma condición.

**Ordenamiento seguro:** solo se aceptan campos de una whitelist por endpoint. Nunca se interpola `sort`/`order` directamente en SQL.

**Búsqueda:** `LIKE ?` con `%término%`; se escapan `%` y `_`. Se aplica a nombre, email, etc., según el recurso.

### 8.6. Fechas, horas, zonas y dinero

| Dato | Formato | Zona |
|---|---|---|
| `appointmentDate` | `YYYY-MM-DD` | Fecha local de la clínica |
| `appointmentTime` | `HH:mm` | Hora local de la clínica |
| `durationMinutes` | entero | Minutos |
| `createdAt`, `updatedAt` | ISO 8601 con `Z` | UTC |
| `paymentDate` | ISO 8601 con `Z` | UTC |
| `startDate`, `birthDate` | `YYYY-MM-DD` | Fecha local |

La clínica opera en `America/Argentina/Buenos_Aires`. Los turnos se almacenan como `DATE`/`TIME` sin zona porque representan una hora de pared (por ejemplo, “09:00 en la clínica”). Los timestamps se almacenan en UTC y se convierten al mostrar.

**Dinero:** `DECIMAL(10,2)` en MySQL. La API devuelve números con dos decimales. Las sumas, saldos y comparaciones se hacen en SQL; no se acumulan montos con `Number` en JavaScript. Si se requiere aritmética en JS, se usa `decimal.js` o se delega en SQL.

### 8.7. IDs

Los IDs son `BIGINT UNSIGNED` en MySQL y se exponen como números JSON. Para este alcance no se supera `Number.MAX_SAFE_INTEGER`; si el sistema creciera, se migraría a strings. Los IDs inválidos (`abc`, `0`, negativos) producen `400`.

### 8.8. Idempotencia

| Operación | Idempotente | Nota |
|---|---|---|
| `GET` | Sí | No modifica estado |
| `PATCH` | No necesariamente | Depende del estado; el cliente debe refrescar |
| `PUT /pets/:id/photo` | Sí | Reemplaza la foto; el mismo hash no reescribe |
| `DELETE` lógico | Sí | Repetir deja `active=false` |
| `DELETE /pets/:id/photo` | Sí | Repetir deja la foto en `NULL` |
| `POST /appointments` | No | Cada POST crea un turno; el solapamiento evita duplicados exactos |
| `POST /payments` | No | Cada POST crea un pago; el saldo evita exceder |
| `POST /auth/register-profile` | Sí por diseño | Si el UID ya existe, devuelve el perfil existente |

No se implementa `Idempotency-Key` en esta versión. Para el registro de perfil, la idempotencia se resuelve por `firebase_uid`.

### 8.9. CORS

Orígenes permitidos en demo:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:4173` (preview de Vite)

Métodos: `GET, POST, PATCH, PUT, DELETE, OPTIONS`.  
Headers permitidos: `Authorization, Content-Type, X-CSRF-Token, X-Request-Id`.  
Headers expuestos: `ETag`, `X-Request-Id`.  
`credentials: true` porque la web usa cookie HttpOnly.  
En producción, `CORS_ORIGIN` es una lista separada por comas.

### 8.10. Respuesta binaria y ETag

- `GET /api/pets/:id/photo` devuelve bytes, no JSON.
- `Content-Type: image/jpeg`.
- `Content-Length` = `photo_size`.
- `ETag: "<photo_sha256>"`.
- `Cache-Control: private, max-age=3600`.
- `X-Content-Type-Options: nosniff`.
- Si `If-None-Match` coincide, responde `304` sin body.
- La URL incluye `?v=<photo_sha256>` para cache busting.
- Los clientes no deben pedir la foto en los listados; solo cuando la van a mostrar.

---

## 9. Seguridad, autenticación y autorización

### 9.1. Modelo de seguridad

PataSana usa **Firebase Authentication** como proveedor de identidad y **MySQL** como fuente de verdad del perfil, rol y estado. La API no emite JWT propios. El **Firebase ID Token** es el access token.

```mermaid
sequenceDiagram
    participant C as Cliente web / Android
    participant F as Firebase Auth
    participant A as Express API
    participant D as MySQL

    C->>F: Login email/password
    F-->>C: ID Token (JWT firmado)
    C->>A: Request + Authorization: Bearer <token>
    A->>F: admin.auth().verifyIdToken(token)
    F-->>A: uid, email, exp, aud, iss
    A->>D: SELECT id, role, active FROM users WHERE firebase_uid = ?
    D-->>A: perfil
    alt usuario activo
        A->>A: autorización por rol y ownership
        A-->>C: 200/201
    else inactivo o sin perfil
        A-->>C: 403/404
    end
```

### 9.2. Obtención y envío del token

- Web: `signInWithEmailAndPassword(auth, email, password)` y `await user.getIdToken()`.
- Android: `FirebaseAuth.getInstance().signInWithEmailAndPassword(...)` y `user.getIdToken(false)`.
- El SDK renueva el token automáticamente. Si la API responde `401 TOKEN_EXPIRED`, el cliente fuerza `getIdToken(true)` y reintenta una vez.
- El token se envía en `Authorization: Bearer <token>`. No se guarda en MySQL ni en logs.

### 9.3. Verificación en Express

```js
// config/firebase.js
import admin from 'firebase-admin';

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  projectId: process.env.FIREBASE_PROJECT_ID,
});

export default admin;
```

```js
// middlewares/authenticate.js
const decoded = await admin.auth().verifyIdToken(token);
// decoded.uid, decoded.email, decoded.email_verified
```

`verifyIdToken` valida firma, emisor, audiencia y expiración. `checkRevoked = true` agrega una consulta a Firebase por request y detecta tokens revocados; para esta demo se usa `false` por rendimiento y se confía en `users.active` de MySQL. Si se requiere revocación inmediata, se activa en operaciones sensibles.

### 9.4. Middleware de autenticación

Pasos:

1. Leer `Authorization`; si falta o no empieza con `Bearer `, `401 UNAUTHORIZED`.
2. Verificar el token con Firebase Admin.
3. Si el token es inválido/expirado, `401 INVALID_TOKEN` / `401 TOKEN_EXPIRED`.
4. Buscar el usuario por `firebase_uid`.
5. Si no existe, `404 PROFILE_NOT_FOUND`.
6. Si `active=false`, `403 ACCOUNT_DISABLED`.
7. Adjuntar `req.user = { id, firebaseUid, email, role, active }`.
8. Continuar.

**Excepción controlada:** `POST /api/auth/register-profile` usa un middleware `authenticateFirebaseOnly` que verifica el token y obtiene `uid`/`email`, pero **no exige** que exista el perfil en MySQL (es justamente el endpoint que lo crea). El resto de los endpoints usa `authenticate`, que sí exige perfil y usuario activo.

**No se confía en** `role`, `userId`, `ownerId` ni `registeredById` enviados en el body.

### 9.5. Autorización por rol

```js
// middlewares/authorize.js
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError(403, 'FORBIDDEN', 'No tenés permisos para esta operación.'));
  }
  next();
};
```

El ownership se valida en el servicio, porque requiere consultar la entidad:

- Cliente: `pet.ownerId === req.user.id`.
- Veterinario: `appointment.veterinarianId === req.user.id` para escritura clínica.
- Tratamiento: `treatment.veterinarianId === req.user.id`.
- Pago: se autoriza por rol, no por ownership del pagador.

### 9.6. Matriz de permisos por endpoint

Leyenda: ✅ permitido; 🟡 permitido con alcance/ownership; 👁 solo lectura; ❌ denegado; P público.

| Endpoint | client | veterinarian | receptionist | admin |
|---|---|---|---|---|
| `GET /config` | P | P | P | P |
| `GET /health` | P | P | P | P |
| `POST /auth/register-profile` | ✅ sin perfil | ✅ sin perfil | ✅ sin perfil | ✅ sin perfil |
| `GET /auth/me` | ✅ | ✅ | ✅ | ✅ |
| `PATCH /auth/me` | ✅ | ✅ | ✅ | ✅ |
| `GET /users` | ❌ | ❌ | 🟡 solo clientes | ✅ |
| `POST /users` | ❌ | ❌ | ❌ | ✅ |
| `GET /users/:id` | ❌ | ❌ | 🟡 solo clientes | ✅ |
| `PATCH /users/:id` | ❌ | ❌ | ❌ | ✅ |
| `POST /users/:id/password-reset` | ❌ | ❌ | ❌ | ✅ |
| `GET /veterinarians` | ✅ | ✅ | ✅ | ✅ |
| `GET /veterinarians/:id/availability` | ✅ | ✅ | ✅ | ✅ |
| `GET /pets` | 🟡 propios | 👁 todos | 👁 todos | 👁 todos |
| `POST /pets` | 🟡 propios | ❌ | ❌ | ✅ |
| `GET /pets/:id` | 🟡 propio | 👁 | 👁 | 👁 |
| `PATCH /pets/:id` | 🟡 propio | ❌ | ❌ | ✅ |
| `DELETE /pets/:id` | 🟡 propio | ❌ | ❌ | ✅ |
| `GET /pets/:id/history` | 🟡 propio | 👁 | ❌ | 👁 |
| `PUT /pets/:id/photo` | 🟡 propio | ❌ | ❌ | ✅ |
| `GET /pets/:id/photo` | 🟡 propio | 👁 | 👁 | 👁 |
| `DELETE /pets/:id/photo` | 🟡 propio | ❌ | ❌ | ✅ |
| `GET /appointments` | 🟡 propios | 🟡 asignados | 👁 todos | 👁 todos |
| `POST /appointments` | 🟡 propio, pending | 🟡 solo sesiones propias | ✅ | ✅ |
| `GET /appointments/:id` | 🟡 propio | 🟡 asignado | 👁 | 👁 |
| `PUT /appointments/:id` | ❌ | ❌ | ✅ | ✅ |
| `PATCH /appointments/:id` | 🟡 cancelar propio | 🟡 propio | ✅ | ✅ |
| `DELETE /appointments/:id` | ❌ | 🟡 propio | ✅ | ✅ |
| `GET /treatments` | 🟡 propios | 🟡 propios | 👁 todos | 👁 todos |
| `POST /treatments` | ❌ | 🟡 propios | ✅ | ✅ |
| `GET /treatments/:id` | 🟡 propio | 🟡 responsable | 👁 | 👁 |
| `PUT /treatments/:id` | ❌ | 🟡 responsable | ✅ | ✅ |
| `DELETE /treatments/:id` | ❌ | 🟡 responsable | ✅ | ✅ |
| `GET /payments` | 🟡 propios | ❌ | 👁 todos | 👁 todos |
| `POST /payments` | ❌ | ❌ | ✅ | ✅ |
| `GET /payments/:id` | 🟡 propio | ❌ | 👁 | 👁 |
| `GET /reports/summary` | ❌ | ❌ | ❌ | ✅ |

**Matices de la matriz:** en turnos, `admin` y `receptionist` no marcan un turno como `completed` (eso es del veterinario asignado), pero sí pueden enviar `notes`, reprogramar y cambiar importes; el veterinario no reprograma turnos ni cambia importes (eso es administrativo); el cliente solo puede cancelar sus propios turnos `pending/confirmed` antes del inicio. En tratamientos, `receptionist` y `admin` tienen ABM completo y el veterinario solo opera los propios.

### 9.7. Reglas de ownership

| Recurso | Regla |
|---|---|
| Pet | `pet.ownerId === req.user.id` para client |
| Appointment (lectura) | `appointment.pet.ownerId === user.id` (client) o `appointment.veterinarianId === user.id` (vet) |
| Appointment (escritura clínica) | `appointment.veterinarianId === user.id` para vet |
| Appointment (escritura administrativa) | `receptionist` y `admin` sin restricción |
| Appointment (DELETE) | `appointment.veterinarianId === user.id` para vet; `receptionist` y `admin` sin restricción |
| Treatment (lectura/ABM) | `treatment.veterinarianId === user.id` para vet; `treatment.pet.ownerId === user.id` para client; `receptionist` y `admin` sin restricción |
| Payment (lectura client) | `payment.appointment.pet.ownerId === user.id` |
| History | `pet.ownerId === user.id` o rol vet/admin |
| Pet photo (lectura) | Mismo alcance que `GET /pets/:id`: dueño, vet, recepción, admin |
| Pet photo (escritura) | `pet.ownerId === user.id` o rol admin |

Cuando el recurso existe pero pertenece a otro usuario, se devuelve `404 NOT_FOUND` para no filtrar existencia. Cuando el rol simplemente no tiene permitida la operación, se devuelve `403 FORBIDDEN`.

### 9.8. Alta y ciclo de vida de usuarios

#### Registro público

1. Cliente crea cuenta en Firebase.
2. Cliente obtiene ID Token.
3. `POST /api/auth/register-profile`.
4. Backend verifica token, toma `uid` y `email` del token.
5. Inserta `users` con `role='client'`, `active=true`.
6. Si el `firebase_uid` ya existe, devuelve `200` con el perfil (idempotente).
7. Si el email ya existe con otro UID, `409 DUPLICATE_EMAIL`.

#### Creación administrativa

`admin` envía `POST /api/users` con email, nombres, rol y teléfono. La API:

1. Valida rol permitido y email libre en MySQL.
2. Crea el usuario en Firebase con `admin.auth().createUser({ email, password?, displayName })`.
3. Inserta el perfil en MySQL.
4. Si el insert falla, intenta `admin.auth().deleteUser(uid)` como compensación.
5. Devuelve `201` sin contraseña.

Si no se envía `password`, se genera un link de establecimiento de contraseña con `generatePasswordResetEmail`.

#### Cambio de rol / desactivación

- Solo admin.
- `PATCH /api/users/:id` con `role` o `active`.
- Si `active=false`, se actualiza MySQL y se llama `admin.auth().updateUser(uid, { disabled: true })`.
- Si `active=true`, se invierte.
- No se puede degradar/desactivar al último admin activo.
- No se puede cambiar el rol propio.

#### Contraseñas

- El cliente cambia su contraseña con Firebase (`updatePassword`).
- El admin puede disparar un reset (`POST /users/:id/password-reset`).
- La API no recibe, no devuelve y no registra contraseñas.
- La DB tiene `password_hash` para usuarios web y `firebase_uid` para usuarios mobile. No se guardan contraseñas en texto plano.

### 9.9. Validación y prevención de inyección SQL

- Validación sintáctica con Zod en `validators/`.
- Validación de dominio en `services/` + `domain/rules/`.
- SQL siempre parametrizado:

```js
const [rows] = await pool.execute(
  'SELECT id, name FROM pets WHERE owner_id = ? AND active = 1',
  [userId]
);
```

- Nunca se concatenan valores en SQL.
- `sort` y `order` se resuelven contra una whitelist; no se interpolan strings libres.
- `LIKE` usa parámetros y escape de comodines.
- Se limita el body a 100 KB y se rechazan arrays/objetos donde se espera un escalar.

### 9.10. Helmet, CORS y body limit

- `helmet()` con defaults; se desactiva `x-powered-by`.
- `cors` con allowlist.
- `express.json({ limit: '100kb', strict: true })`.
- `trust proxy` solo si se despliega detrás de un proxy conocido; en local, `false`.
- Timeout de servidor y de queries para evitar requests colgadas.

### 9.11. Manejo seguro de errores y logs

- `AppError` con `status`, `code`, `message`, `details`, `isOperational`.
- El error handler central:
  - mapea `SyntaxError` de JSON a `400 INVALID_JSON`;
  - mapea `ER_DUP_ENTRY` a `409 DUPLICATE`;
  - mapea `ER_NO_REFERENCED_ROW_2` a `422 INVALID_REFERENCE`;
  - mapea `ER_ROW_IS_REFERENCED_2` a `409 RESOURCE_IN_USE`;
  - en `NODE_ENV=production`, no devuelve stack;
  - registra `requestId`, ruta, método, status y usuario (sin token ni body sensible).
- `pino-http` con redacción de `authorization`, `password`, `token`, `firebaseUid` si se considera sensible.
- No se loguean emails completos en producción; se usa `userId`.

### 9.12. Modelo de amenazas

| Amenaza | Mitigación |
|---|---|
| Robo de ID Token | HTTPS, expiración corta, no loguear, `checkRevoked` opcional, Firebase revoca |
| IDOR (acceder a recursos ajenos) | Ownership en servicios; 404 para recursos fuera de alcance |
| Escalada de rol | Rol desde MySQL; solo admin asigna roles; body ignorado |
| Inyección SQL | Consultas parametrizadas; whitelist de ordenamiento |
| Doble reserva concurrente | Transacción + bloqueo del veterinario + consulta de solapamiento |
| Pago excedido | Transacción + suma de pagos + CHECK de negocio |
| Enumeración de IDs | 404 para recursos ajenos; IDs no secuenciales no son requisito |
| CORS mal configurado | Allowlist explícita; sin `*` con credenciales |
| Fuga de secretos | `.env` y service account fuera de Git; `.gitignore` |
| Errores verbosos | Error handler central; sin stack/SQL en producción |
| Contraseñas en logs | La API nunca las recibe; redacción adicional |

### 9.13. Firestore: límites y reglas

Firestore **no** almacena entidades de dominio. Solo datos complementarios:

- Preferencias del usuario.
- Notificaciones.
- Configuración visual de la app.

Regla general propuesta:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/preferences/{docId} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /users/{uid}/notifications/{notificationId} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if false; // solo backend/admin
    }
  }
}
```

La API no proxyfica Firestore en esta versión. Si el backend necesita crear notificaciones, usa Firebase Admin SDK y reglas que impidan escritura directa del cliente. Esto satisface la consigna móvil de “al menos un documento/colección” sin duplicar datos clínicos.

**Fotos de mascotas:** no se guardan en Firestore. Se guardan en MySQL (`pets.photo_*`) y se sirven por `GET /api/pets/:id/photo`. Firestore solo contiene preferencias y notificaciones.

### 9.14. Validación de imágenes de mascotas

La foto se sube por `PUT /api/pets/:id/photo` con `multipart/form-data`. El campo se llama `photo`.

| Validación | Regla |
|---|---|
| Autenticación | Bearer obligatorio |
| Autorización | Dueño o admin |
| Tamaño | 1 byte–1.048.576 bytes (1 MB) |
| Tipo | `image/jpeg` |
| Magic bytes | `FF D8 FF` |
| Dimensiones | Lado máximo 4096 px; imagen decodificable |
| Nombre de archivo | Se ignora; no se usa para rutas |
| Hash | SHA-256 sobre los bytes |
| Persistencia | `pets.photo_data` como `MEDIUMBLOB` |
| Listados | Nunca incluyen `photo_data` |

**Controles:**
- `multer` con `memoryStorage` y `limits.fileSize = 1048576`.
- Validar magic bytes, no confiar en `Content-Type`.
- Rechazar SVG y GIF.
- Rechazar imágenes corruptas o de 0×0.
- Calcular `photo_sha256`; si coincide con el actual, no reescribir.
- Guardar `photo_size` real y `photo_updated_at` en UTC.
- No registrar el binario ni el Base64 en logs.
- Si se usa `sharp`, re-encodear a JPEG y quitar EXIF. Si no, el cliente ya re-encodea al comprimir.

---

## 10. Especificación de endpoints

### 10.0. Convenciones comunes

- Base: `/api`.
- Todos los endpoints protegidos requieren `Authorization: Bearer <firebase-id-token>`.
- Las respuestas JSON usan el envelope de §8.2/§8.3. La descarga de foto es binaria (§8.10).
- Los IDs de ruta son enteros positivos; si no, `400 INVALID_PATH_PARAM`.
- Los cuerpos JSON inválidos producen `400 INVALID_JSON`.
- Los campos desconocidos se rechazan con `422 UNKNOWN_FIELD` cuando el validador usa `.strict()`.
- Las fechas y horas siguen §8.6.
- Los errores de negocio usan los códigos del catálogo de §11.4.
- Los endpoints de listado aceptan paginación, filtros y ordenamiento según §8.5.
- Ningún endpoint devuelve `firebaseUid` ni contraseñas.

---

### 10.1. Autenticación y perfil

#### 10.1.1. Registrar perfil de cliente

**Método HTTP:** `POST`  
**Endpoint:** `/api/auth/register-profile`  
**Descripción:** crea el perfil de dominio en MySQL para una cuenta de Firebase ya autenticada. El rol asignado es siempre `client`. Es idempotente por `firebase_uid`.

**Autenticación:** requerida (Firebase ID Token).  
**Autorización:** cualquier identidad Firebase válida que todavía no tenga perfil; no requiere rol previo.

**Parámetros de ruta:** ninguno.

**Query parameters:** ninguno.

**Headers:**
- `Authorization: Bearer <token>` (obligatorio)
- `Content-Type: application/json`
- `Accept: application/json`

**Request Body:**

```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "phone": "3511234567"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `firstName` | string | Sí | 1–100, se recorta, sin caracteres de control |
| `lastName` | string | Sí | 1–100, se recorta, sin caracteres de control |
| `phone` | string | No | ≤ 30, dígitos, `+`, `-`, espacios |

**Validaciones:**
- Token válido; `uid` y `email` se obtienen del token.
- `email` no puede estar vinculado a otro `firebase_uid`.
- No se aceptan `email`, `role`, `active` ni `firebaseUid` en el body (`422 FORBIDDEN_FIELD`).
- Si el perfil ya existe para ese `uid`, se devuelve `200` con el perfil existente.

**Flujo de ejecución:**
1. `authenticate` verifica el token y obtiene `uid`/`email`.
2. Se busca `users` por `firebase_uid`.
3. Si existe, se devuelve `200` con el DTO (sin crear nada).
4. Si no existe, se valida el body.
5. Se inserta `users` con `role='client'`, `active=true`.
6. Si hay colisión de email, se revierte y se devuelve `409`.
7. Se devuelve `201` con el perfil.

**Respuesta exitosa:** `201 Created` (o `200 OK` si ya existía)

```json
{
  "success": true,
  "data": {
    "id": 15,
    "firstName": "Juan",
    "lastName": "Pérez",
    "email": "juan@example.com",
    "phone": "3511234567",
    "role": "client",
    "active": true,
    "createdAt": "2026-11-29T12:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
  }
}
```

**Respuestas de error:**

| Código | code | Cuándo |
|---|---|---|
| `401` | `UNAUTHORIZED` | Falta el token o el esquema Bearer |
| `401` | `INVALID_TOKEN` / `TOKEN_EXPIRED` | Token inválido o vencido |
| `409` | `DUPLICATE_EMAIL` | El email pertenece a otro `firebase_uid` |
| `422` | `VALIDATION_ERROR` / `FORBIDDEN_FIELD` | Datos inválidos o campos prohibidos |
| `503` | `SERVICE_UNAVAILABLE` | MySQL o Firebase no disponible |

**Efectos sobre el dominio:** crea un `User` con rol `client`.  
**Persistencia:** `INSERT INTO users (...) VALUES (...)`; índice único en `firebase_uid` y `email`.  
**Consideraciones:** la creación de la cuenta Firebase ocurre en el cliente; la API no puede revertirla. La idempotencia permite reintentar si MySQL falló.

---

#### 10.1.2. Obtener perfil propio

**Método HTTP:** `GET`  
**Endpoint:** `/api/auth/me`  
**Descripción:** devuelve el perfil, rol y estado del usuario autenticado.

**Autenticación:** requerida.  
**Autorización:** cualquier usuario con perfil activo.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** token válido; perfil existente; usuario activo.

**Flujo de ejecución:**
1. `authenticate` verifica el token y carga `req.user`.
2. Se devuelve el DTO del usuario.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": 15,
    "firstName": "Juan",
    "lastName": "Pérez",
    "email": "juan@example.com",
    "phone": "3511234567",
    "role": "client",
    "active": true,
    "createdAt": "2026-11-29T12:00:00.000Z",
    "updatedAt": "2026-11-29T12:00:00.000Z"
  }
}
```

**Respuestas de error:** `401 UNAUTHORIZED`, `401 INVALID_TOKEN`, `403 ACCOUNT_DISABLED`, `404 PROFILE_NOT_FOUND`, `500 INTERNAL_ERROR`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por `firebase_uid` con `JOIN`/mapeo.  
**Consideraciones:** si no hay perfil, el cliente debe llamar a `register-profile`.

---

#### 10.1.3. Actualizar perfil propio

**Método HTTP:** `PATCH`  
**Endpoint:** `/api/auth/me`  
**Descripción:** permite editar nombre, apellido y teléfono propios.

**Autenticación:** requerida.  
**Autorización:** cualquier usuario activo; solo sus propios datos.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "firstName": "Juan Carlos",
  "phone": "3511234567"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `firstName` | string | No | 1–100 |
| `lastName` | string | No | 1–100 |
| `phone` | string | No | ≤ 30; `null` permitido para borrar |

Debe enviarse al menos un campo.

**Validaciones:**
- `email`, `role`, `active`, `firebaseUid` prohibidos (`422 FORBIDDEN_FIELD`).
- No se permiten strings vacíos en nombres.
- No se puede modificar otro usuario por esta ruta.

**Flujo:** validar → `UPDATE users SET ... WHERE id = req.user.id` → devolver DTO actualizado.

**Respuesta exitosa:** `200 OK` con el perfil actualizado.

**Errores:** `401`, `403 ACCOUNT_DISABLED`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** modifica `User`.  
**Persistencia:** `UPDATE` por `id`; `updated_at` automático.  
**Consideraciones:** el cambio de email se hace en Firebase, no acá.

---

### 10.2. Usuarios

#### 10.2.1. Listar usuarios

**Método HTTP:** `GET`  
**Endpoint:** `/api/users`  
**Descripción:** lista usuarios con filtros. `admin` ve todos; `receptionist` solo clientes.

**Autenticación:** requerida.  
**Autorización:** `admin`; `receptionist` con `role=client` forzado.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `role` | enum | — | `client`, `veterinarian`, `receptionist`, `admin`; receptionist solo puede pedir `client` |
| `active` | boolean | — | `true`/`false` |
| `search` | string | — | ≤ 100; busca en nombre, apellido, email |
| `page` | entero | 1 | ≥ 1 |
| `limit` | entero | 20 | 1–100 |
| `sort` | enum | `createdAt` | `createdAt`, `firstName`, `lastName`, `email`, `role` |
| `order` | enum | `desc` | `asc`, `desc` |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** roles válidos; `receptionist` no puede consultar roles privilegiados; `active` booleano; paginación válida.

**Flujo:**
1. Autorizar rol.
2. Si es receptionist, forzar `role=client`.
3. Construir `WHERE` parametrizado con filtros.
4. Ejecutar `COUNT(*)` y `SELECT` paginado.
5. Mapear a DTO sin `firebaseUid`.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "id": 15,
      "firstName": "Juan",
      "lastName": "Pérez",
      "email": "juan@example.com",
      "phone": "3511234567",
      "role": "client",
      "active": true,
      "createdAt": "2026-11-29T12:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

**Errores:** `401`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con filtros y paginación; índice propuesto `(role, active)`.  
**Consideraciones:** no se expone `firebaseUid`; el receptionist recibe solo clientes y campos de contacto.

---

#### 10.2.2. Crear usuario

**Método HTTP:** `POST`  
**Endpoint:** `/api/users`  
**Descripción:** crea una cuenta en Firebase y su perfil en MySQL. Solo `admin`.

**Autenticación:** requerida.  
**Autorización:** `admin`.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "email": "veterinario@patasana.com",
  "firstName": "Marcos",
  "lastName": "Di Filippo",
  "phone": "3511234567",
  "role": "veterinarian",
  "password": "123456"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `email` | string | Sí | Formato válido, ≤ 255, único |
| `firstName` | string | Sí | 1–100 |
| `lastName` | string | Sí | 1–100 |
| `phone` | string | No | ≤ 30 |
| `role` | enum | No | Default `client`; valores permitidos |
| `password` | string | No | ≥ 6 si se envía; no se almacena ni se devuelve |

**Validaciones:** email único en MySQL y Firebase; rol permitido; password mínima; nombres válidos.

**Flujo:**
1. Validar body y rol.
2. Verificar email libre en MySQL.
3. `admin.auth().createUser({ email, password?, displayName })`.
4. Insertar perfil en MySQL con `firebase_uid` devuelto.
5. Si el insert falla, `admin.auth().deleteUser(uid)` (compensación best-effort).
6. Si no se envió password, enviar email de reset.
7. Devolver `201`.

**Respuesta exitosa:** `201 Created`

```json
{
  "success": true,
  "data": {
    "id": 16,
    "firstName": "Marcos",
    "lastName": "Di Filippo",
    "email": "veterinario@patasana.com",
    "phone": "3511234567",
    "role": "veterinarian",
    "active": true,
    "createdAt": "2026-11-29T12:10:00.000Z",
    "updatedAt": "2026-11-29T12:10:00.000Z"
  }
}
```

**Errores:** `401`, `403 FORBIDDEN`, `409 DUPLICATE_EMAIL`, `422 VALIDATION_ERROR`, `502 FIREBASE_ERROR`, `503 SERVICE_UNAVAILABLE`.

**Efectos:** crea `User` en Firebase y MySQL.  
**Persistencia:** `INSERT users`; no se guarda password.  
**Consideraciones:** Firebase y MySQL no comparten transacción; la compensación es explícita. Si el usuario de Firebase ya existía sin perfil, se devuelve `409 FIREBASE_USER_EXISTS` y se indica usar el flujo de vinculación (fuera de alcance).

---

#### 10.2.3. Obtener usuario por ID

**Método HTTP:** `GET`  
**Endpoint:** `/api/users/:id`  
**Descripción:** devuelve el detalle de un usuario. `receptionist` solo puede consultar clientes.

**Autenticación:** requerida.  
**Autorización:** `admin`; `receptionist` si el usuario es `client`.

**Parámetros de ruta:**

| Parámetro | Tipo | Reglas |
|---|---|---|
| `id` | entero | > 0 |

**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** ID válido; usuario existente; si es receptionist, rol `client`.

**Flujo:** buscar por ID → verificar alcance → mapear DTO.

**Respuesta exitosa:** `200 OK` con el usuario.

**Errores:** `400 INVALID_PATH_PARAM`, `401`, `403 FORBIDDEN`, `404 NOT_FOUND`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por PK.  
**Consideraciones:** el perfil propio se consulta en `/auth/me`, no acá.

---

#### 10.2.4. Actualizar usuario

**Método HTTP:** `PATCH`  
**Endpoint:** `/api/users/:id`  
**Descripción:** actualiza datos, rol o estado de un usuario. Solo `admin`.

**Autenticación:** requerida.  
**Autorización:** `admin`.

**Parámetros de ruta:** `id` entero > 0.

**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "firstName": "Marcos",
  "lastName": "Di Filippo",
  "phone": "3511234567",
  "role": "veterinarian",
  "active": true
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `firstName` | string | No | 1–100 |
| `lastName` | string | No | 1–100 |
| `phone` | string/null | No | ≤ 30 |
| `role` | enum | No | Roles válidos |
| `active` | boolean | No | Activa/desactiva |
| `email` | — | Prohibido | `422 EMAIL_IMMUTABLE` |

Debe enviarse al menos un campo.

**Validaciones:**
- No cambiar el rol propio (`409 SELF_ROLE_CHANGE`).
- No desactivar/degradar al último admin activo (`409 LAST_ADMIN`).
- Si `active` cambia, sincronizar Firebase (`disabled`).
- Si el rol cambia, no se modifican datos históricos.

**Flujo:**
1. Verificar que el usuario exista.
2. Aplicar reglas de último admin/rol propio.
3. `UPDATE users` en MySQL.
4. Si cambió `active`, `admin.auth().updateUser(uid, { disabled: !active })`.
5. Devolver DTO actualizado.

**Respuesta exitosa:** `200 OK` con el usuario.

**Errores:** `400`, `401`, `403`, `404`, `409 LAST_ADMIN`/`SELF_ROLE_CHANGE`, `422`, `502 FIREBASE_ERROR`.

**Efectos:** modifica `User` y, opcionalmente, Firebase.  
**Persistencia:** `UPDATE users`; `updated_at` automático.  
**Consideraciones:** si Firebase falla después de MySQL, se registra el error y se devuelve `502`; el estado local puede quedar desincronizado y requiere reintento administrativo. Documentar esta compensación.

---

#### 10.2.5. Enviar reset de contraseña

**Método HTTP:** `POST`  
**Endpoint:** `/api/users/:id/password-reset`  
**Descripción:** envía un email de restablecimiento de contraseña de Firebase al usuario. **(Extensión propuesta de soporte administrativo;** el cliente también puede disparar el reset desde Firebase.)

**Autenticación:** requerida.  
**Autorización:** `admin`.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** vacío.

**Validaciones:** usuario existente; email válido en Firebase.

**Flujo:** buscar usuario → `admin.auth().generatePasswordResetEmail(email)` → `204`.

**Respuesta exitosa:** `204 No Content`.

**Errores:** `401`, `403`, `404`, `502 FIREBASE_ERROR`, `503`.

**Efectos:** envía un email; no modifica MySQL.  
**Persistencia:** ninguna.  
**Consideraciones:** la API nunca genera ni conoce la nueva contraseña.

---

### 10.3. Veterinarios y disponibilidad

> **Estado:** implementado en `src/services/veterinarians.service.js`, `src/services/availability.service.js` y `src/routes/veterinarians.routes.js`.

#### 10.3.1. Listar veterinarios

**Método HTTP:** `GET`  
**Endpoint:** `/api/veterinarians`  
**Descripción:** devuelve una proyección mínima de los usuarios con rol `veterinarian` para que un cliente pueda elegir profesional. Es una vista de proyección, no una entidad nueva.

**Autenticación:** requerida.  
**Autorización:** cualquier usuario activo.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `active` | boolean | `true` | Clientes solo pueden pedir `true`; admin puede pedir `false`/`all` |
| `search` | string | — | ≤ 100; nombre/apellido |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** `active` booleano; client no puede listar inactivos.

**Flujo:** `SELECT id, first_name, last_name, active FROM users WHERE role='veterinarian' AND active=?` → mapear.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": [
    { "id": 2, "firstName": "Marcos", "lastName": "Di Filippo", "active": true },
    { "id": 7, "firstName": "Laura", "lastName": "Gómez", "active": true }
  ]
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` filtrado.  
**Consideraciones:** no se exponen email, teléfono ni `firebaseUid` a clientes.

---

#### 10.3.2. Consultar disponibilidad

**Método HTTP:** `GET`  
**Endpoint:** `/api/veterinarians/:id/availability`  
**Descripción:** devuelve los horarios de inicio disponibles para un veterinario en una fecha y duración, sin exponer turnos de otros clientes.

**Autenticación:** requerida.  
**Autorización:** cualquier usuario activo.

**Parámetros de ruta:**

| Parámetro | Tipo | Reglas |
|---|---|---|
| `id` | entero | > 0; debe ser un veterinario activo |

**Query parameters:**

| Parámetro | Tipo | Obligatorio | Default | Reglas |
|---|---|---|---|---|
| `date` | date | Sí | — | `YYYY-MM-DD`; cliente: hoy o futuro |
| `durationMinutes` | entero | No | 30 | 30–510, múltiplo de 30 |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:**
- Veterinario existente, activo y con rol `veterinarian`.
- Fecha válida; cliente no puede consultar fechas pasadas.
- Duración válida.
- El cierre no puede superar 17:30.

**Flujo:**
1. Validar veterinario y fecha.
2. Consultar turnos no cancelados del veterinario/fecha.
3. Generar candidatos desde 09:00 hasta `17:30 - duration`, en pasos de 30.
4. Excluir los que se superponen con intervalos ocupados.
5. Devolver slots y franjas ocupadas (solo horas).

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "veterinarianId": 2,
    "date": "2026-12-02",
    "durationMinutes": 30,
    "openingTime": "09:00",
    "closingTime": "17:30",
    "slots": ["09:00", "09:30", "10:30", "11:00"],
    "busy": [
      { "start": "10:00", "end": "10:30" }
    ]
  }
}
```

**Errores:** `401`, `403`, `404 VETERINARIAN_NOT_FOUND`, `422 VALIDATION_ERROR`/`PAST_DATE_NOT_ALLOWED`/`INVALID_DURATION`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` de intervalos no cancelados.  
**Consideraciones:** la disponibilidad es **orientativa**; el POST de turno vuelve a validar dentro de una transacción. La respuesta no incluye mascota, cliente ni motivo de los turnos ocupados.

---

### 10.4. Mascotas

#### 10.4.1. Listar mascotas

**Método HTTP:** `GET`  
**Endpoint:** `/api/pets`  
**Descripción:** lista mascotas según el alcance del usuario.

**Autenticación:** requerida.  
**Autorización:** `client` solo las propias; `veterinarian`, `receptionist` y `admin` pueden listar todas.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `ownerId` | entero | — | Solo staff; client lo ignora/se fuerza a sí mismo |
| `active` | boolean | — | Filtra activas/inactivas |
| `species` | enum | — | `dog`, `cat`, `bird`, `rodent`, `other` |
| `search` | string | — | ≤ 100; nombre/raza |
| `page` | entero | 1 | ≥ 1 |
| `limit` | entero | 20 | 1–100 |
| `sort` | enum | `createdAt` | `name`, `createdAt`, `species` |
| `order` | enum | `desc` | `asc`/`desc` |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** ownership; enums; paginación.

**Flujo:**
1. Si es client, `WHERE owner_id = req.user.id`.
2. Si es staff y envía `ownerId`, filtrar por ese dueño.
3. Aplicar filtros y paginación.
4. `JOIN users` para el resumen del dueño.
5. Mapear DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "id": 3,
      "ownerId": 15,
      "owner": { "id": 15, "firstName": "Juan", "lastName": "Pérez" },
      "name": "Luna",
      "species": "dog",
      "breed": "Mestiza",
      "sex": "female",
      "birthDate": "2021-05-10",
      "weight": 12.5,
      "active": true,
      "hasPhoto": true,
      "photoMime": "image/jpeg",
      "photoSize": 184320,
      "photoSha256": "9f2c...e1",
      "photoUpdatedAt": "2026-11-29T15:20:00.000Z",
      "photoUrl": "/api/pets/3/photo?v=9f2c...e1",
      "createdAt": "2026-11-20T10:00:00.000Z",
      "updatedAt": "2026-11-20T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con `JOIN users` y filtros; se seleccionan `photo_sha256`, `photo_size`, `photo_updated_at` y `(photo_sha256 IS NOT NULL) AS has_photo`. **Nunca** se selecciona `photo_data`.  
**Consideraciones:** si `hasPhoto=false`, `photoUrl` es `null`. La URL de foto se calcula en el servicio y se versiona con el hash.

---

#### 10.4.2. Crear mascota

**Método HTTP:** `POST`  
**Endpoint:** `/api/pets`  
**Descripción:** registra una mascota. El cliente la crea para sí mismo; el admin puede crearla para un cliente (extensión administrativa). Recepción y veterinario no crean mascotas en esta versión.

**Autenticación:** requerida.  
**Autorización:** `client` (propia), `admin`. Veterinario y receptionist no crean mascotas.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "ownerId": 15,
  "name": "Luna",
  "species": "dog",
  "breed": "Mestiza",
  "sex": "female",
  "birthDate": "2021-05-10",
  "weight": 12.5
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `ownerId` | entero | Admin: sí; client: prohibido | Dueño `client` activo |
| `name` | string | Sí | 1–100 |
| `species` | enum | Sí | `dog`, `cat`, `bird`, `rodent`, `other` |
| `breed` | string | No | ≤ 100 |
| `sex` | enum | No | Default `unknown`; `male`, `female`, `unknown` |
| `birthDate` | date | No | No futura |
| `weight` | decimal | No | > 0, ≤ 9999.99 |

**Validaciones:** dueño válido; enums; fecha; peso; ownership.

**Flujo:**
1. Determinar `ownerId`: client = `req.user.id`; admin = body.
2. Validar que el dueño sea `client` activo.
3. Validar datos.
4. Insertar `pets` con `active=true`.
5. Devolver `201`.

**Respuesta exitosa:** `201 Created` con el DTO de la mascota.

**Errores:** `401`, `403`, `404 OWNER_NOT_FOUND`, `422 INVALID_OWNER`/`VALIDATION_ERROR`, `500`.

**Efectos:** crea `Pet`.  
**Persistencia:** `INSERT pets`; FK `owner_id`.  
**Consideraciones:** un cliente no puede asignar la mascota a otro dueño. La foto **no** se crea en este endpoint: se sube después con `PUT /api/pets/:id/photo`.

---

#### 10.4.3. Obtener mascota

**Método HTTP:** `GET`  
**Endpoint:** `/api/pets/:id`  
**Descripción:** devuelve el detalle de una mascota.

**Autenticación:** requerida.  
**Autorización:** dueño; vet/receptionist/admin.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia y ownership.

**Flujo:** buscar por ID con `JOIN users` → verificar alcance → DTO.

**Respuesta exitosa:** `200 OK` con la mascota.

**Errores:** `400`, `401`, `403`, `404 NOT_FOUND`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por PK; incluye metadatos de foto pero no `photo_data`.  
**Consideraciones:** para un cliente, una mascota ajena devuelve `404` para no revelar existencia. El DTO incluye `hasPhoto`, `photoMime`, `photoSize`, `photoSha256`, `photoUpdatedAt` y `photoUrl`.

---

#### 10.4.4. Actualizar mascota

**Método HTTP:** `PUT`  
**Endpoint:** `/api/pets/:id`  
**Descripción:** reemplaza los datos editables de una mascota.

**Autenticación:** requerida.  
**Autorización:** dueño; `admin`. Recepción y veterinario no editan datos administrativos en esta versión.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "name": "Luna",
  "species": "dog",
  "breed": "Mestiza",
  "sex": "female",
  "birthDate": "2021-05-10",
  "weight": 13.2,
  "active": true
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `name` | string | Sí | 1–100 |
| `species` | enum | Sí | `dog`, `cat`, `bird`, `rodent`, `other` |
| `breed` | string/null | Sí | ≤ 100; puede ser `null` |
| `sex` | enum | Sí | `male`, `female`, `unknown` |
| `birthDate` | date/null | Sí | No futura; puede ser `null` |
| `weight` | decimal/null | Sí | > 0, ≤ 9999.99; puede ser `null` |
| `ownerId` | — | Prohibido | El dueño no se puede modificar |
| `active` | boolean | No | Solo admin |

**Validaciones:** ownership; `ownerId` inmutable; `active` solo admin; reglas de mascota.

**Flujo:**

1. Buscar la mascota.
2. Verificar existencia y permisos del usuario.
3. Validar los datos completos recibidos.
4. Si se intenta desactivar, comprobar que no tenga turnos futuros pendientes o confirmados.
5. Ejecutar `UPDATE`.
6. Devolver el DTO actualizado.

**Respuesta exitosa:** `200 OK` con la mascota.

**Errores:** `400`, `401`, `403`, `404`, `409 PET_HAS_FUTURE_APPOINTMENTS`, `422`, `500`.

**Efectos:** modifica `Pet`.  
**Persistencia:** `UPDATE pets`; `updated_at` automático.  
**Consideraciones:** `PUT` requiere enviar todos los campos editables, incluso aquellos cuyo valor sea `null`. La reactivación de una mascota solo la puede realizar un administrador. La foto se reemplaza o elimina con los endpoints `/pets/:id/photo`, no con este `PUT`.

---

#### 10.4.5. Dar de baja mascota

**Método HTTP:** `DELETE`  
**Endpoint:** `/api/pets/:id`  
**Descripción:** baja lógica (`active=false`). No borra el registro.

**Autenticación:** requerida.  
**Autorización:** dueño o `admin`.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:**
- Mascota existente y del dueño (o admin).
- Si ya está inactiva, `204` idempotente.
- Si tiene turnos futuros `pending/confirmed`, `409 PET_HAS_FUTURE_APPOINTMENTS`.
- No se borra físicamente.

**Flujo:** buscar → verificar turnos futuros → `UPDATE pets SET active=0` → `204`.

**Respuesta exitosa:** `204 No Content`.

**Errores:** `400`, `401`, `403`, `404`, `409 PET_HAS_FUTURE_APPOINTMENTS`, `500`.

**Efectos:** `Pet.active=false`; el historial se conserva y la foto no se borra.  
**Persistencia:** `UPDATE` lógico.  
**Consideraciones:** la baja no cancela turnos pasados ni tratamientos; solo impide nuevas operaciones. Para quitar la foto, usar `DELETE /api/pets/:id/photo`.

---

#### 10.4.6. Consultar historial clínico de una mascota

**Método HTTP:** `GET`  
**Endpoint:** `/api/pets/:id/history`  
**Descripción:** devuelve el historial derivado de turnos completados y tratamientos de la mascota.

**Autenticación:** requerida.  
**Autorización:** dueño; `veterinarian`; `admin`. Recepción no accede.

**Parámetros de ruta:** `id` entero > 0.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `from` | date | — | `YYYY-MM-DD` |
| `to` | date | — | `>= from` |
| `includeCancelled` | boolean | `false` | Incluir turnos cancelados |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia; ownership; rango de fechas.

**Flujo:**
1. Verificar mascota y alcance.
2. Consultar turnos `completed` (y cancelados si se pide) con veterinario y tratamiento.
3. Consultar tratamientos de la mascota.
4. Calcular resumen: turnos completados, tratamientos, tratamientos activos.
5. Devolver DTO de historial.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "pet": { "id": 3, "name": "Luna", "species": "dog" },
    "summary": {
      "completedAppointments": 4,
      "treatments": 2,
      "activeTreatments": 1
    },
    "appointments": [
      {
        "id": 31,
        "appointmentDate": "2026-11-10",
        "appointmentTime": "10:00",
        "durationMinutes": 30,
        "reason": "Control",
        "status": "completed",
        "notes": "Evolución favorable.",
        "veterinarian": { "id": 2, "firstName": "Marcos", "lastName": "Di Filippo" },
        "treatmentId": 5
      }
    ],
    "treatments": [
      {
        "id": 5,
        "name": "Tratamiento dermatológico",
        "status": "active",
        "totalSessions": 4,
        "completedSessions": 2,
        "startDate": "2026-11-01"
      }
    ]
  }
}
```

**Errores:** `400`, `401`, `403`, `404`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` de turnos/tratamientos; no hay tabla `history`.  
**Consideraciones:** el historial no duplica información; se compone en el servicio.

---

#### 10.4.7. Subir o reemplazar foto

**Método HTTP:** `PUT`  
**Endpoint:** `/api/pets/:id/photo`  
**Descripción:** sube o reemplaza la foto JPEG de una mascota. Es idempotente por hash.

**Autenticación:** requerida.  
**Autorización:** dueño de la mascota o `admin`.

**Parámetros de ruta:** `id` entero > 0.

**Query parameters:** ninguno.

**Headers:**
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`
- `Accept: application/json`

**Request Body:** `multipart/form-data` con un archivo en el campo `photo`.

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `photo` | archivo | Sí | JPEG; 1 byte–1 MB; lado máximo 4096 px |

**Validaciones:**
- Ownership o admin.
- Tamaño real ≤ 1.048.576 bytes.
- Magic bytes JPEG (`FF D8 FF`).
- Dimensiones decodificables y ≤ 4096 px.
- No SVG, GIF, PNG ni WebP en esta versión.
- Hash SHA-256 calculado en el servidor.

**Flujo de ejecución:**
1. `authenticate` y autorización de ownership.
2. `multer` en memoria con límite de 1 MB.
3. Validar tipo, tamaño, magic bytes y dimensiones.
4. Calcular `photo_sha256`.
5. Comparar con el hash actual. Si es igual, responder `200` sin reescribir.
6. `UPDATE pets SET photo_data=?, photo_mime='image/jpeg', photo_size=?, photo_sha256=?, photo_updated_at=UTC_TIMESTAMP() WHERE id=?`.
7. Devolver metadatos y `photoUrl`.

**Respuesta exitosa:** `200 OK` (o `201` si no existía foto)

```json
{
  "success": true,
  "data": {
    "petId": 3,
    "hasPhoto": true,
    "photoMime": "image/jpeg",
    "photoSize": 184320,
    "photoSha256": "9f2c...e1",
    "photoUpdatedAt": "2026-11-29T15:20:00.000Z",
    "photoUrl": "/api/pets/3/photo?v=9f2c...e1"
  }
}
```

**Respuestas de error:**

| Código | code | Cuándo |
|---|---|---|
| `400` | `INVALID_PATH_PARAM` | ID inválido |
| `401` | `UNAUTHORIZED` / `INVALID_TOKEN` | Sin token o token inválido |
| `403` | `FORBIDDEN` | No es dueño/admin |
| `404` | `PET_NOT_FOUND` | Mascota inexistente o fuera de alcance |
| `413` | `PHOTO_TOO_LARGE` | Supera 1 MB |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | No es JPEG |
| `422` | `INVALID_IMAGE` | Magic bytes/dimensiones inválidas |
| `500` | `INTERNAL_ERROR` | Error inesperado |
| `503` | `SERVICE_UNAVAILABLE` | DB no disponible |

**Efectos:** actualiza la foto de `Pet`; no modifica otros campos.  
**Persistencia:** `UPDATE pets` de `photo_data`, `photo_mime`, `photo_size`, `photo_sha256`, `photo_updated_at`. No se usa transacción: es una sola fila.  
**Consideraciones:** el cliente comprime antes de subir; el servidor no acepta Base64. `photo_updated_at` se setea solo en esta operación y en el borrado.

---

#### 10.4.8. Descargar foto

**Método HTTP:** `GET`  
**Endpoint:** `/api/pets/:id/photo`  
**Descripción:** devuelve la foto binaria JPEG de la mascota.

**Autenticación:** requerida.  
**Autorización:** dueño; `veterinarian`; `receptionist`; `admin`.

**Parámetros de ruta:** `id` entero > 0.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `v` | string | — | Cache busting; el servidor lo ignora |

**Headers:**
- `Authorization: Bearer <token>`
- `Accept: image/jpeg`
- `If-None-Match` (opcional)

**Request Body:** no aplica.

**Validaciones:** existencia de mascota, ownership/rol y foto no nula.

**Flujo de ejecución:**
1. Autenticar y verificar alcance.
2. `SELECT photo_data, photo_mime, photo_size, photo_sha256, photo_updated_at FROM pets WHERE id=? AND photo_data IS NOT NULL`.
3. Si no hay fila: `404 PHOTO_NOT_FOUND`.
4. Comparar `If-None-Match` con `"<photo_sha256>"`.
5. Si coincide: `304 Not Modified`, sin body.
6. Si no: responder `200` con headers y bytes.

**Respuesta exitosa:** `200 OK` binario

```http
Content-Type: image/jpeg
Content-Length: 184320
ETag: "9f2c...e1"
Cache-Control: private, max-age=3600
X-Content-Type-Options: nosniff
Content-Disposition: inline; filename="pet-3.jpg"
```

**Respuesta sin cambios:** `304 Not Modified` con `ETag`, sin body.

**Respuestas de error:** envelope JSON con `400`, `401`, `403`, `404 PHOTO_NOT_FOUND`, `500`, `503`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` de la foto por PK; es la única consulta que lee `photo_data`.  
**Consideraciones:** no usa el envelope JSON en el éxito. No devuelve Base64. Los clientes deben cachear por `photo_sha256`.

---

#### 10.4.9. Eliminar foto

**Método HTTP:** `DELETE`  
**Endpoint:** `/api/pets/:id/photo`  
**Descripción:** elimina la foto de la mascota. No elimina la mascota.

**Autenticación:** requerida.  
**Autorización:** dueño de la mascota o `admin`.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** mascota existente; ownership o admin. Si no hay foto, `204` idempotente.

**Flujo de ejecución:**
1. Autenticar y verificar ownership.
2. `UPDATE pets SET photo_data=NULL, photo_mime=NULL, photo_size=NULL, photo_sha256=NULL, photo_updated_at=NULL WHERE id=?`.
3. Responder `204`.

**Respuesta exitosa:** `204 No Content`.

**Errores:** `400`, `401`, `403`, `404 PET_NOT_FOUND`, `500`, `503`.

**Efectos:** la mascota queda sin foto; el resto de los datos no cambia.  
**Persistencia:** `UPDATE pets` a `NULL` en las columnas `photo_*`.  
**Consideraciones:** es idempotente. Los clientes deben invalidar la caché y mostrar el placeholder.

---

### 10.5. Turnos y agenda

> **Estado:** implementado en `src/routes`, `src/controllers`, `src/services`, `src/repositories`, `src/validators` y `src/domain/rules`.

#### 10.5.1. Listar turnos

**Método HTTP:** `GET`  
**Endpoint:** `/api/appointments`  
**Descripción:** lista turnos según el alcance del usuario, con filtros de agenda.

**Autenticación:** requerida.  
**Autorización:** `client` solo turnos de sus mascotas; `veterinarian` solo los asignados a él; `receptionist`/`admin` todos.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `date` | date | — | Día exacto |
| `from` | date | — | `YYYY-MM-DD` |
| `to` | date | — | `>= from` |
| `status` | enum | — | `pending`, `confirmed`, `completed`, `cancelled` |
| `veterinarianId` | entero | — | Staff; vet se fuerza a sí mismo |
| `petId` | entero | — | Debe estar en el alcance |
| `treatmentId` | entero | — | Filtra sesiones |
| `ownerId` | entero | — | Solo staff |
| `page` | entero | 1 | ≥ 1 |
| `limit` | entero | 20 | 1–100 |
| `sort` | enum | `appointmentDate` | `appointmentDate`, `appointmentTime`, `createdAt`, `status` |
| `order` | enum | `desc` | `asc`/`desc` |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** fechas coherentes; enums; ownership; paginación.

**Flujo:**
1. Aplicar alcance por rol:
   - client: `JOIN pets` y `pets.owner_id = req.user.id`;
   - vet: `appointments.veterinarian_id = req.user.id`;
   - receptionist/admin: sin restricción.
2. Aplicar filtros.
3. `COUNT(*)` y `SELECT` paginado con `JOIN pets`, `users` (dueño y veterinario).
4. Mapear DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "id": 101,
      "petId": 3,
      "pet": { "id": 3, "name": "Luna", "species": "dog", "ownerId": 15 },
      "owner": { "id": 15, "firstName": "Juan", "lastName": "Pérez" },
      "veterinarianId": 2,
      "veterinarian": { "id": 2, "firstName": "Marcos", "lastName": "Di Filippo" },
      "treatmentId": null,
      "appointmentDate": "2026-12-02",
      "appointmentTime": "09:30",
      "durationMinutes": 30,
      "reason": "Control general",
      "status": "pending",
      "amount": 10000,
      "notes": null,
      "createdAt": "2026-11-29T12:30:00.000Z",
      "updatedAt": "2026-11-29T12:30:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con `JOIN` y filtros; índice `(veterinarian_id, appointment_date, appointment_time)` y `(status, appointment_date)`.  
**Consideraciones:** el cliente nunca recibe turnos de otros clientes; no se usa un endpoint “all” para clientes.

---

#### 10.5.2. Crear turno

**Método HTTP:** `POST`  
**Endpoint:** `/api/appointments`  
**Descripción:** crea un turno. El cliente lo solicita en estado `pending`; recepción/admin y veterinario lo crean `confirmed`. Recepción/admin pueden crear turnos regulares o sesiones; el veterinario solo crea **sesiones de sus propios tratamientos**.

**Autenticación:** requerida.  
**Autorización:** `client` (mascota propia), `veterinarian` (solo sesiones de tratamientos propios), `receptionist`, `admin`.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "petId": 3,
  "veterinarianId": 2,
  "treatmentId": null,
  "appointmentDate": "2026-12-02",
  "appointmentTime": "09:30",
  "durationMinutes": 30,
  "reason": "Control general",
  "amount": 10000,
  "notes": null,
  "status": "pending"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `petId` | entero | Sí | Mascota activa y en alcance |
| `veterinarianId` | entero | Sí | Usuario `veterinarian` activo |
| `treatmentId` | entero/null | No | Si existe, debe coincidir con mascota y veterinario |
| `appointmentDate` | date | Sí | Cliente: hoy/futuro; staff/vet: cualquier fecha |
| `appointmentTime` | time | Sí | `HH:00` o `HH:30` |
| `durationMinutes` | entero | No | Default 30; 30–510; múltiplo de 30 |
| `reason` | string | Sí | 1–255 |
| `amount` | decimal | Staff: opcional; client: prohibido | ≥ 0; default configuración |
| `notes` | string/null | Vet/staff: opcional; client: prohibido | ≤ 2000 |
| `status` | enum | Client: prohibido | Cliente crea `pending`; staff/vet crean `confirmed` |

**Reglas por rol:**
- **Client:** `petId` debe ser propio y activo; `status` se fuerza a `pending`; `amount` se fuerza al importe base; `notes`, `amount`, `status` y `treatmentId` en el body producen `422 FORBIDDEN_FIELD`; fecha y hora no pasadas.
- **Veterinarian:** `veterinarianId` debe ser él mismo; debe enviar `treatmentId` de un tratamiento propio y activo; no crea turnos regulares (para eso está recepción/admin); el turno se crea `confirmed`; fechas pasadas permitidas para registros históricos; `amount` y `notes` opcionales.
- **Receptionist/Admin:** cualquier mascota/cliente/veterinario; `treatmentId` opcional para crear sesiones; el turno se crea `confirmed`; fechas pasadas permitidas; `amount` y `notes` opcionales.

**Validaciones:**
- Todas las de §5.3.
- `reason` no vacío.
- `durationMinutes` y horario dentro de la franja.
- Tratamiento activo, de la misma mascota y veterinario; sesiones no excedidas.
- Solapamiento con turnos no cancelados del veterinario.

**Flujo de ejecución:**
1. Validar body y permisos.
2. Resolver `pet`, `veterinarian`, `treatment` y verificar alcance.
3. Aplicar defaults por rol (estado, importe, duración).
4. `BEGIN`.
5. `SELECT id FROM users WHERE id = ? AND role='veterinarian' AND active=1 FOR UPDATE` para serializar la agenda del veterinario.
6. Consultar solapamientos:
   ```sql
   SELECT id
     FROM appointments
    WHERE veterinarian_id = ?
      AND appointment_date = ?
      AND status <> 'cancelled'
      AND TIME_TO_SEC(appointment_time) < ?
      AND TIME_TO_SEC(appointment_time) + duration_minutes * 60 > ?
    FOR UPDATE;
   ```
7. Si hay filas, `ROLLBACK` y `409 SLOT_OVERLAP`.
8. Si hay tratamiento, contar sesiones no canceladas y validar `totalSessions`.
9. `INSERT appointments`.
10. `COMMIT`.
11. Devolver `201` con el turno.

**Respuesta exitosa:** `201 Created` con el DTO del turno.

**Errores:**

| Código | code | Cuándo |
|---|---|---|
| `400` | `INVALID_JSON` | JSON inválido |
| `401` | `UNAUTHORIZED` | Sin token |
| `403` | `FORBIDDEN` | Rol no permitido |
| `404` | `PET_NOT_FOUND` / `TREATMENT_NOT_FOUND` | Recurso inexistente o fuera de alcance |
| `409` | `SLOT_OVERLAP` | Horario ocupado |
| `409` | `TREATMENT_SESSIONS_EXCEEDED` | Se superó el total de sesiones |
| `409` | `TREATMENT_NOT_ACTIVE` | El tratamiento no está activo |
| `422` | `INVALID_TIME` / `INVALID_DURATION` / `OUT_OF_SCHEDULE` / `PAST_DATE_NOT_ALLOWED` / `TREATMENT_MISMATCH` / `TREATMENT_REQUIRED` / `INACTIVE_PET` / `INVALID_VETERINARIAN` | Regla de dominio |
| `422` | `FORBIDDEN_FIELD` | Cliente envía estado/importe/notas/tratamiento |
| `500` | `INTERNAL_ERROR` | Error inesperado |

**Efectos:** crea `Appointment`; si es sesión, incrementa las sesiones ocupadas del tratamiento.  
**Persistencia:** `INSERT appointments`; bloqueo y consulta en la misma transacción; índice de agenda.  
**Consideraciones:** la validación de disponibilidad es transaccional. Si dos requests compiten, una gana y la otra recibe `409`. El bloqueo del usuario veterinario serializa la agenda y evita la carrera incluso sin filas previas. Completar sesiones no cierra automáticamente el tratamiento.

---

#### 10.5.3. Obtener turno

**Método HTTP:** `GET`  
**Endpoint:** `/api/appointments/:id`  
**Descripción:** devuelve el detalle del turno, incluyendo pagos y saldo.

**Autenticación:** requerida.  
**Autorización:** dueño de la mascota; veterinario asignado; receptionist/admin.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia y alcance.

**Flujo:** buscar con `JOIN` de mascota, dueño y veterinario → verificar alcance → consultar pagos → calcular saldo → DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": 101,
    "petId": 3,
    "pet": { "id": 3, "name": "Luna", "species": "dog", "ownerId": 15 },
    "owner": { "id": 15, "firstName": "Juan", "lastName": "Pérez" },
    "veterinarianId": 2,
    "veterinarian": { "id": 2, "firstName": "Marcos", "lastName": "Di Filippo" },
    "treatmentId": null,
    "appointmentDate": "2026-12-02",
    "appointmentTime": "09:30",
    "durationMinutes": 30,
    "reason": "Control general",
    "status": "confirmed",
    "amount": 10000,
    "notes": null,
    "payments": [
      { "id": 8, "amount": 5000, "method": "cash", "paymentDate": "2026-12-02T12:05:00.000Z" }
    ],
    "billing": { "amount": 10000, "paid": 5000, "balance": 5000 },
    "createdAt": "2026-11-29T12:30:00.000Z",
    "updatedAt": "2026-12-02T12:05:00.000Z"
  }
}
```

**Errores:** `401`, `403`, `404 APPOINTMENT_NOT_FOUND`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` del turno + `SELECT` de pagos; saldo en SQL.  
**Consideraciones:** el saldo se calcula, no se almacena. Un cliente solo ve sus propios pagos.

---

#### 10.5.4. Actualizar turno

**Método HTTP:** `PATCH`  
**Endpoint:** `/api/appointments/:id`  
**Descripción:** cambia estado, notas, fecha/hora, duración, veterinario o importe, según rol y estado.

**Autenticación:** requerida.  
**Autorización:** dueño (solo cancelación); veterinario asignado; receptionist/admin (administrativo).

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "status": "confirmed",
  "appointmentDate": "2026-12-03",
  "appointmentTime": "10:00",
  "durationMinutes": 60,
  "veterinarianId": 2,
  "reason": "Control y vacunación",
  "notes": "Paciente estable.",
  "amount": 12000
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `status` | enum | No | Transición válida |
| `appointmentDate` | date | No | Solo `pending/confirmed` |
| `appointmentTime` | time | No | Grilla de 30 |
| `durationMinutes` | entero | No | 30–510, múltiplo de 30 |
| `veterinarianId` | entero | No | Veterinario activo |
| `reason` | string | No | 1–255 |
| `notes` | string/null | No | Vet/recepción/admin; cliente no |
| `amount` | decimal | No | Solo receptionist/admin; ≥ 0; no menor a lo ya pagado |

Debe enviarse al menos un campo.

**Reglas por rol:**
- **Client:** solo `status: "cancelled"` sobre un turno propio `pending/confirmed` y antes del inicio. Cualquier otro campo → `422 FORBIDDEN_FIELD`.
- **Veterinarian:** solo sus turnos. Puede confirmar, completar (con `notes` no vacío), cancelar, cambiar motivo y notas. **No** reprograma ni cambia veterinario, duración o importe (eso lo hace recepción/admin).
- **Receptionist:** cualquier turno. Puede confirmar, cancelar, reprogramar, cambiar veterinario/motivo/importe y enviar `notes`. No puede marcar `completed`.
- **Admin:** igual que recepción; no reemplaza al veterinario en el cierre clínico.

**Validaciones:**
- Transición permitida (§4.5).
- Si se reprograma o cambia veterinario, revalidar solapamiento excluyendo el turno actual (`id <> ?`).
- Si se cambia `amount`, no puede ser menor a `SUM(payments.amount)` → `409 AMOUNT_BELOW_PAID`.
- Si se cancela y hay pagos, `409 APPOINTMENT_HAS_PAYMENTS`.
- Si el cliente cancela después del inicio, `409 CANCELLATION_NOT_ALLOWED`.
- Si se completa, `notes` no vacío para veterinario → `422 NOTES_REQUIRED`.
- Si el turno tiene tratamiento, el veterinario no se puede reasignar.
- Completar una sesión **no** actualiza automáticamente el tratamiento.

**Flujo:**
1. Buscar turno con mascota, dueño y veterinario.
2. Autorizar según rol y estado.
3. Validar campos y transición.
4. `BEGIN`.
5. Bloquear veterinario(s) involucrado(s).
6. Bloquear el turno y revalidar estado.
7. Si cambia fecha/hora/veterinario/duración, revalidar solapamiento.
8. Validar pagos e importe cuando corresponde.
9. `UPDATE appointments`.
10. `COMMIT`.
11. Devolver DTO.

**Respuesta exitosa:** `200 OK` con el turno actualizado.

**Errores:**

| Código | code | Cuándo |
|---|---|---|
| `400` | `INVALID_JSON` | Entrada malformada |
| `401` | `UNAUTHORIZED` | Sin token |
| `403` | `FORBIDDEN` | Turno ajeno o rol sin permiso |
| `404` | `APPOINTMENT_NOT_FOUND` | Turno inexistente o fuera de alcance |
| `409` | `SLOT_OVERLAP` | Nueva franja ocupada |
| `409` | `INVALID_STATE_TRANSITION` | Transición no permitida |
| `409` | `APPOINTMENT_HAS_PAYMENTS` | Cancelación con pagos |
| `409` | `CANCELLATION_NOT_ALLOWED` | Cliente intenta cancelar un turno ya iniciado |
| `409` | `AMOUNT_BELOW_PAID` | El nuevo importe es menor a lo pagado |
| `409` | `TREATMENT_SESSIONS_EXCEEDED` | Sesiones excedidas |
| `422` | `VALIDATION_ERROR` / `FORBIDDEN_FIELD` | Datos inválidos o campo no permitido |
| `422` | `NOTES_REQUIRED` | El veterinario completa sin notas |
| `500` | `INTERNAL_ERROR` | Error inesperado |

**Efectos:** modifica `Appointment`; puede cancelar una sesión.  
**Persistencia:** `UPDATE appointments` en una transacción con revalidación de solapamiento y pagos.  
**Consideraciones:** `completed` y `cancelled` son terminales. El cierre del tratamiento no es automático. Para eliminar físicamente el turno se usa `DELETE /api/appointments/:id`.

---

#### 10.5.5. Reemplazar turno

**Método HTTP:** `PUT`  
**Endpoint:** `/api/appointments/:id`  
**Descripción:** reemplaza todos los datos administrativos del turno.

**Autenticación:** requerida.  
**Autorización:** `receptionist` y `admin`.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "petId": 3,
  "veterinarianId": 2,
  "treatmentId": null,
  "appointmentDate": "2026-12-03",
  "appointmentTime": "10:00",
  "durationMinutes": 60,
  "reason": "Control y vacunación",
  "amount": 12000,
  "notes": "Paciente estable.",
  "status": "confirmed"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `petId` | entero | Sí | Mascota activa |
| `veterinarianId` | entero | Sí | Veterinario activo |
| `treatmentId` | entero/null | Sí | Puede ser `null`; si existe, debe coincidir con mascota y veterinario |
| `appointmentDate` | date | Sí | Cualquier fecha válida |
| `appointmentTime` | time | Sí | `HH:00` o `HH:30` |
| `durationMinutes` | entero | Sí | 30–510, múltiplo de 30 |
| `reason` | string | Sí | 1–255 |
| `amount` | decimal | Sí | ≥ 0; no menor a lo pagado |
| `notes` | string/null | Sí | ≤ 2000; puede ser `null` |
| `status` | enum | Sí | `pending`, `confirmed` o `cancelled` |

**Reglas:**

- Solo recepción/admin.
- El turno actual debe estar `pending` o `confirmed`; `completed` y `cancelled` son terminales.
- La transición de estado debe ser válida; `completed` no se acepta con `PUT`.
- Si se indica un tratamiento, debe estar activo y coincidir con mascota y veterinario.
- Si se asigna un tratamiento nuevo, no se puede superar `totalSessions`.
- Si cambia fecha, hora, duración o veterinario, se revalida el solapamiento excluyendo el turno actual.
- Si se cancela, no puede tener pagos.
- `amount` no puede ser menor a `SUM(payments.amount)`.

**Flujo:**
1. Verificar rol y existencia del turno.
2. Validar estado actual y transición.
3. Validar mascota, veterinario y tratamiento.
4. Validar fecha, hora, duración y agenda.
5. `BEGIN`.
6. Bloquear veterinario(s) involucrado(s).
7. Bloquear el turno y revalidar estado.
8. Validar sesiones del tratamiento si cambia.
9. Validar pagos e importe.
10. Revalidar solapamiento.
11. `UPDATE appointments`.
12. `COMMIT`.
13. Devolver detalle.

**Respuesta exitosa:** `200 OK` con el turno actualizado.

**Errores:** `401`, `403`, `404 APPOINTMENT_NOT_FOUND`/`PET_NOT_FOUND`/`TREATMENT_NOT_FOUND`, `409 SLOT_OVERLAP`/`INVALID_STATE_TRANSITION`/`APPOINTMENT_HAS_PAYMENTS`/`AMOUNT_BELOW_PAID`/`TREATMENT_SESSIONS_EXCEEDED`/`TREATMENT_NOT_ACTIVE`, `422 VALIDATION_ERROR`/`INVALID_TIME`/`INVALID_DURATION`/`OUT_OF_SCHEDULE`/`TREATMENT_MISMATCH`/`INVALID_VETERINARIAN`/`INACTIVE_PET`, `500`.

**Efectos:** reemplaza los datos del turno. No elimina pagos.  
**Persistencia:** `UPDATE appointments` dentro de una transacción.  
**Consideraciones:** `PUT` es administrativo. El veterinario y el cliente usan `PATCH`.

---

#### 10.5.6. Eliminar turno

**Método HTTP:** `DELETE`  
**Endpoint:** `/api/appointments/:id`  
**Descripción:** elimina físicamente el turno y todos sus pagos asociados.

**Autenticación:** requerida.  
**Autorización:** veterinario asignado; `receptionist` y `admin` todos.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:**
- Turno existente.
- Veterinario asignado, recepción o admin.
- No se permite un borrado parcial.

**Flujo:**
1. Verificar autenticación y alcance.
2. `BEGIN`.
3. `SELECT id, veterinarian_id FROM appointments WHERE id = ? FOR UPDATE`.
4. Si no existe: `ROLLBACK` y `404`.
5. Eliminar pagos del turno.
6. Eliminar el turno.
7. `COMMIT`.
8. Responder `204`.

**SQL de la transacción:**

```sql
START TRANSACTION;

SELECT id, veterinarian_id
FROM appointments
WHERE id = ?
FOR UPDATE;

DELETE FROM payments
WHERE appointment_id = ?;

DELETE FROM appointments
WHERE id = ?;

COMMIT;
```

**Respuesta exitosa:** `204 No Content`.

**Errores:** `401`, `403`, `404 APPOINTMENT_NOT_FOUND`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** elimina físicamente el turno y sus pagos. No modifica el estado del tratamiento.  
**Persistencia:** borrado en cascada manual dentro de una transacción.  
**Consideraciones:** es una operación destructiva; el frontend debe pedir confirmación. Si el turno era una sesión, el tratamiento conserva su estado actual y no se cierra automáticamente.

---

### 10.6. Tratamientos

> **Estado:** implementado en `src/routes`, `src/controllers`, `src/services`, `src/repositories`, `src/validators` y `src/domain/rules`.

#### 10.6.1. Listar tratamientos

**Método HTTP:** `GET`  
**Endpoint:** `/api/treatments`  
**Descripción:** lista tratamientos según el alcance del usuario.

**Autenticación:** requerida.  
**Autorización:** `client` propios; `veterinarian` propios; `receptionist` y `admin` todos.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `petId` | entero | — | En alcance |
| `veterinarianId` | entero | — | Staff; vet se fuerza a sí mismo |
| `status` | enum | — | `active`, `completed`, `cancelled` |
| `from` | date | — | `startDate >=` |
| `to` | date | — | `startDate <=` |
| `page` | entero | 1 | ≥ 1 |
| `limit` | entero | 20 | 1–100 |
| `sort` | enum | `startDate` | `startDate`, `createdAt`, `status` |
| `order` | enum | `desc` | `asc`/`desc` |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** ownership; enums; paginación.

**Flujo:** aplicar alcance → filtros → `COUNT` + `SELECT` con `JOIN pets/users` → incluir progreso → DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "id": 5,
      "petId": 3,
      "pet": { "id": 3, "name": "Luna", "species": "dog" },
      "veterinarianId": 2,
      "veterinarian": { "id": 2, "firstName": "Marcos", "lastName": "Di Filippo" },
      "name": "Tratamiento dermatológico",
      "notes": "Control cada 15 días.",
      "totalSessions": 4,
      "completedSessions": 2,
      "scheduledSessions": 1,
      "cancelledSessions": 0,
      "remainingSessions": 1,
      "startDate": "2026-11-01",
      "status": "active",
      "createdAt": "2026-11-01T09:00:00.000Z",
      "updatedAt": "2026-11-20T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con agregados de sesiones (`COUNT`) por `treatment_id`.  
**Consideraciones:** el progreso se calcula, no se almacena.

---

#### 10.6.2. Crear tratamiento

**Método HTTP:** `POST`  
**Endpoint:** `/api/treatments`  
**Descripción:** crea un tratamiento para una mascota. El veterinario lo crea para sí mismo; recepción y admin pueden asignar un veterinario.

**Autenticación:** requerida.  
**Autorización:** `veterinarian` (propio), `receptionist` y `admin` (todos).

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "petId": 3,
  "veterinarianId": 2,
  "name": "Tratamiento dermatológico",
  "notes": "Control cada 15 días.",
  "totalSessions": 4,
  "startDate": "2026-11-01"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `petId` | entero | Sí | Mascota activa |
| `veterinarianId` | entero | Vet: prohibido; recepción/admin: sí | Veterinario activo; el vet se fuerza a sí mismo |
| `name` | string | Sí | 1–150 |
| `notes` | string/null | No | ≤ 2000 |
| `totalSessions` | entero | Sí | > 0 |
| `startDate` | date | Sí | Fecha válida; puede ser pasada |
| `status` | — | Prohibido | Se crea `active` |

**Validaciones:** mascota existente/activa; veterinario activo; total > 0; nombre; fecha.

**Flujo:** validar → resolver `veterinarianId` (vet = `req.user.id`; staff = body) → insertar `treatments` con `status='active'` → `201`.

**Respuesta exitosa:** `201 Created` con el tratamiento.

**Errores:** `401`, `403`, `404 PET_NOT_FOUND`, `422 VALIDATION_ERROR`/`INVALID_VETERINARIAN`/`INACTIVE_PET`/`VETERINARIAN_ID_REQUIRED`/`VETERINARIAN_ID_FORBIDDEN`, `500`.

**Efectos:** crea `Treatment`.  
**Persistencia:** `INSERT treatments`.  
**Consideraciones:** las sesiones se crean después con `POST /appointments` y `treatmentId`.

---

#### 10.6.3. Obtener tratamiento

**Método HTTP:** `GET`  
**Endpoint:** `/api/treatments/:id`  
**Descripción:** devuelve el detalle y progreso del tratamiento.

**Autenticación:** requerida.  
**Autorización:** dueño de la mascota; veterinario responsable; `receptionist` y `admin` todos.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia y alcance.

**Flujo:** buscar → verificar alcance → contar sesiones por estado → DTO con progreso.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": 5,
    "petId": 3,
    "pet": { "id": 3, "name": "Luna", "species": "dog" },
    "veterinarianId": 2,
    "veterinarian": { "id": 2, "firstName": "Marcos", "lastName": "Di Filippo" },
    "name": "Tratamiento dermatológico",
    "notes": "Control cada 15 días.",
    "totalSessions": 4,
    "completedSessions": 2,
    "scheduledSessions": 1,
    "cancelledSessions": 0,
    "remainingSessions": 1,
    "startDate": "2026-11-01",
    "status": "active",
    "createdAt": "2026-11-01T09:00:00.000Z",
    "updatedAt": "2026-11-20T10:00:00.000Z"
  }
}
```

**Errores:** `401`, `403`, `404 TREATMENT_NOT_FOUND`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` + agregados.  
**Consideraciones:** `remainingSessions = totalSessions - completedSessions - scheduledSessions`.

---

#### 10.6.4. Actualizar tratamiento

**Método HTTP:** `PUT`  
**Endpoint:** `/api/treatments/:id`  
**Descripción:** reemplaza los datos editables y cambia el estado del tratamiento.

**Autenticación:** requerida.  
**Autorización:** `veterinarian` responsable; `receptionist` y `admin` todos.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "name": "Tratamiento dermatológico",
  "notes": "Se extendió una sesión.",
  "totalSessions": 5,
  "startDate": "2026-11-01",
  "status": "completed"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `name` | string | Sí | 1–150 |
| `notes` | string/null | Sí | ≤ 2000; puede ser `null` |
| `totalSessions` | entero | Sí | > 0; ≥ sesiones agendadas/completadas |
| `startDate` | date | Sí | Fecha válida |
| `status` | enum | Sí | `active` o `completed`; `cancelled` se usa con `DELETE` |
| `petId` | — | Prohibido | Inmutable |
| `veterinarianId` | — | Prohibido | Inmutable |

**Validaciones:**
- Veterinario responsable, recepción o admin.
- `completed` y `cancelled` son terminales.
- `active -> completed` permitido.
- `active -> active` permitido.
- `completed -> active` prohibido.
- `cancelled -> cualquier estado` prohibido.
- No reducir `totalSessions` por debajo de `completed + scheduled`.
- `status = cancelled` se rechaza; usar `DELETE`.
- Al completar, permitir aunque no estén todas las sesiones.
- Completar no cancela sesiones pendientes.

**Flujo:**
1. Buscar tratamiento y verificar alcance.
2. Validar campos y transición.
3. `BEGIN`.
4. `SELECT status FROM treatments WHERE id=? FOR UPDATE`.
5. Contar sesiones `completed` y `scheduled`.
6. Validar total y transición.
7. `UPDATE treatments`.
8. `COMMIT`.
9. Devolver DTO.

**Respuesta exitosa:** `200 OK` con el tratamiento actualizado.

**Errores:** `401`, `403`, `404 TREATMENT_NOT_FOUND`, `409 INVALID_STATE_TRANSITION`/`TOTAL_SESSIONS_TOO_LOW`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** modifica `Treatment`. No elimina sesiones ni pagos.  
**Persistencia:** `UPDATE treatments` en transacción con bloqueo de fila.  
**Consideraciones:** recepción y admin pueden editar cualquier tratamiento; el veterinario solo los propios. La baja se hace con `DELETE`.

---

#### 10.6.5. Eliminar tratamiento

**Método HTTP:** `DELETE`  
**Endpoint:** `/api/treatments/:id`  
**Descripción:** elimina el tratamiento, todas sus sesiones y todos sus pagos relacionados. Usa una transacción.

**Autenticación:** requerida.  
**Autorización:** `veterinarian` responsable; `receptionist` y `admin` todos.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:**
- Tratamiento existente.
- Veterinario responsable, recepción o admin.
- No se permite un borrado parcial.

**Flujo:**
1. Verificar autenticación y alcance.
2. `BEGIN`.
3. `SELECT id FROM treatments WHERE id=? FOR UPDATE`.
4. Si no existe: `ROLLBACK` y `404`.
5. Eliminar pagos de las sesiones del tratamiento.
6. Eliminar turnos del tratamiento.
7. Eliminar el tratamiento.
8. `COMMIT`.
9. Responder `204`.

**SQL de la transacción:**

```sql
START TRANSACTION;

SELECT id
FROM treatments
WHERE id = ?
FOR UPDATE;

DELETE p
FROM payments p
INNER JOIN appointments a ON a.id = p.appointment_id
WHERE a.treatment_id = ?;

DELETE FROM appointments
WHERE treatment_id = ?;

DELETE FROM treatments
WHERE id = ?;

COMMIT;
```

**Respuesta exitosa:** `204 No Content`.

**Errores:** `401`, `403`, `404 TREATMENT_NOT_FOUND`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** elimina físicamente el tratamiento, sus turnos y sus pagos.  
**Persistencia:** borrado en cascada manual dentro de una transacción.  
**Consideraciones:** no hay borrado lógico. La confirmación se pide en el frontend. Si una operación falla, se revierte todo.

---

### 10.7. Pagos

#### 10.7.1. Listar pagos

**Método HTTP:** `GET`  
**Endpoint:** `/api/payments`  
**Descripción:** lista pagos según el alcance del usuario.

**Autenticación:** requerida.  
**Autorización:** `client` pagos de sus mascotas; `receptionist`/`admin` todos; `veterinarian` no.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `appointmentId` | entero | — | En alcance |
| `from` | date | — | `paymentDate >=` |
| `to` | date | — | `paymentDate <=` |
| `method` | enum | — | `cash`, `transfer`, `card` |
| `page` | entero | 1 | ≥ 1 |
| `limit` | entero | 20 | 1–100 |
| `sort` | enum | `paymentDate` | `paymentDate`, `amount` |
| `order` | enum | `desc` | `asc`/`desc` |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** ownership; enums; fechas.

**Flujo:** aplicar alcance (`JOIN appointments/pets` para client) → filtros → `COUNT` + `SELECT` → DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": [
    {
      "id": 8,
      "appointmentId": 101,
      "amount": 5000,
      "method": "cash",
      "paymentDate": "2026-12-02T12:05:00.000Z",
      "registeredById": 3,
      "registeredBy": { "id": 3, "firstName": "Gianluca", "lastName": "Vilca" },
      "createdAt": "2026-12-02T12:05:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con `JOIN users`; índice por `appointment_id`, `payment_date`.  
**Consideraciones:** el cliente ve solo pagos de sus turnos; no ve el pagador si es personal.

---

#### 10.7.2. Registrar pago

**Método HTTP:** `POST`  
**Endpoint:** `/api/payments`  
**Descripción:** registra un pago total o parcial de un turno.

**Autenticación:** requerida.  
**Autorización:** `receptionist`, `admin`.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "appointmentId": 101,
  "amount": 5000,
  "method": "cash",
  "paymentDate": "2026-12-02T12:05:00.000Z"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `appointmentId` | entero | Sí | Turno existente |
| `amount` | decimal | Sí | > 0, dos decimales |
| `method` | enum | Sí | `cash`, `transfer`, `card` |
| `paymentDate` | datetime | No | Default ahora; no futura |

**Validaciones:**
- Turno no cancelado.
- `amount <= saldo` (`appointments.amount - SUM(payments)`).
- `registeredById = req.user.id`.
- No se acepta `registeredById` en el body (`422 FORBIDDEN_FIELD`).

**Flujo:**
1. Validar body y rol.
2. `BEGIN`.
3. `SELECT id, amount, status FROM appointments WHERE id=? FOR UPDATE`.
4. Verificar estado y calcular `SUM(payments.amount)`.
5. Si `sum + amount > appointment.amount`, `ROLLBACK` y `409 PAYMENT_EXCEEDS_BALANCE`.
6. `INSERT payments`.
7. `COMMIT`.
8. Devolver `201`.

**Respuesta exitosa:** `201 Created`

```json
{
  "success": true,
  "data": {
    "id": 9,
    "appointmentId": 101,
    "amount": 5000,
    "method": "cash",
    "paymentDate": "2026-12-02T12:05:00.000Z",
    "registeredById": 3,
    "createdAt": "2026-12-02T12:05:00.000Z"
  }
}
```

**Errores:**

| Código | code | Cuándo |
|---|---|---|
| `400` | `INVALID_JSON` | JSON roto |
| `401` | `UNAUTHORIZED` | Sin token |
| `403` | `FORBIDDEN` | Rol no autorizado |
| `404` | `APPOINTMENT_NOT_FOUND` | Turno inexistente |
| `409` | `APPOINTMENT_CANCELLED` | Turno cancelado |
| `409` | `PAYMENT_EXCEEDS_BALANCE` | Supera el saldo |
| `422` | `INVALID_AMOUNT` / `INVALID_METHOD` / `FORBIDDEN_FIELD` | Datos inválidos |
| `500` | `INTERNAL_ERROR` | Error inesperado |

**Efectos:** crea `Payment`; actualiza el saldo calculado.  
**Persistencia:** `INSERT payments`; bloqueo del turno y suma en la misma transacción.  
**Consideraciones:** no se permiten pagos negativos, devoluciones ni modificación de pagos en esta versión. La suma se hace en SQL para evitar floats.

---

#### 10.7.3. Obtener pago

**Método HTTP:** `GET`  
**Endpoint:** `/api/payments/:id`  
**Descripción:** devuelve el detalle de un pago.

**Autenticación:** requerida.  
**Autorización:** dueño del turno; receptionist/admin.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia y alcance.

**Flujo:** buscar pago con `JOIN appointments/pets` → verificar ownership → DTO.

**Respuesta exitosa:** `200 OK` con el pago.

**Errores:** `400`, `401`, `403`, `404`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por PK con `JOIN`.  
**Consideraciones:** el cliente no ve pagos de otros clientes.

---

### 10.8. Reportes

#### 10.8.1. Resumen administrativo

**Método HTTP:** `GET`  
**Endpoint:** `/api/reports/summary`  
**Descripción:** devuelve métricas y balance para el dashboard del administrador.

**Autenticación:** requerida.  
**Autorización:** `admin`.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `from` | date | Primer día del mes actual | `YYYY-MM-DD` |
| `to` | date | Hoy | `>= from` |

**Headers:** `Authorization`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** rango válido; máximo razonable no impuesto.

**Flujo:**
1. Validar rango.
2. Ejecutar agregados:
   - usuarios por rol/activos;
   - mascotas activas/total;
   - turnos por estado en el rango;
   - tratamientos por estado;
   - pagos por método y total;
   - facturado: suma de `appointments.amount` con `status='completed'` y fecha en rango;
   - cobrado: suma de `payments.amount` con `payment_date` en rango;
   - saldo pendiente: suma de `amount - pagado` por turnos completados en rango.
3. Devolver DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "range": { "from": "2026-11-01", "to": "2026-11-29" },
    "users": { "total": 12, "active": 10, "byRole": { "client": 8, "veterinarian": 2, "receptionist": 1, "admin": 1 } },
    "pets": { "total": 15, "active": 14 },
    "appointments": {
      "total": 40,
      "byStatus": { "pending": 5, "confirmed": 10, "completed": 20, "cancelled": 5 }
    },
    "treatments": {
      "total": 6,
      "byStatus": { "active": 3, "completed": 2, "cancelled": 1 }
    },
    "billing": {
      "billed": 200000,
      "collected": 150000,
      "outstanding": 50000,
      "paymentsByMethod": { "cash": 80000, "transfer": 50000, "card": 20000 }
    }
  }
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** consultas agregadas con índices por fecha/estado.  
**Consideraciones:** el balance se calcula desde pagos y turnos, no desde valores manuales. `collected` se mide por `paymentDate`; `outstanding` se calcula sobre los turnos completados del rango.

---

### 10.9. Configuración pública

#### 10.9.1. Obtener configuración

**Método HTTP:** `GET`  
**Endpoint:** `/api/config`  
**Descripción:** expone constantes no sensibles para que web y Android no dupliquen valores. **(Extensión propuesta** para centralizar el importe base y los horarios.)

**Autenticación:** no requerida.  
**Autorización:** pública.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Accept`.

**Request Body:** no aplica.

**Validaciones:** ninguna.

**Flujo:** leer variables de entorno y devolver DTO.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "currency": "ARS",
    "defaultConsultationAmount": 10000,
    "slotMinutes": 30,
    "openingTime": "09:00",
    "closingTime": "17:30",
    "photoMaxBytes": 1048576,
    "photoMaxDimension": 4096,
    "timezone": "America/Argentina/Buenos_Aires"
  }
}
```

**Errores:** `500`.

**Efectos:** ninguno.  
**Persistencia:** ninguna.  
**Consideraciones:** no expone secretos ni configuración de infraestructura.

---

### 10.10. Salud

#### 10.10.1. Health check

**Método HTTP:** `GET`  
**Endpoint:** `/api/health`  
**Descripción:** verifica que la API, MySQL y la inicialización de Firebase estén operativos. **(Extensión de operación;** no es requisito funcional de las consignas, pero facilita la demo y el diagnóstico.)

**Autenticación:** no requerida.  
**Autorización:** pública.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Accept`.

**Request Body:** no aplica.

**Validaciones:** ninguna.

**Flujo:**
1. `SELECT 1` en MySQL.
2. Verificar que Firebase Admin esté inicializado.
3. Devolver `200` o `503`.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "db": "up",
    "firebase": "initialized",
    "timestamp": "2026-11-29T15:00:00.000Z"
  }
}
```

**Errores:** `503 SERVICE_UNAVAILABLE` si DB/Firebase falla.

**Efectos:** ninguno.  
**Persistencia:** `SELECT 1`.  
**Consideraciones:** no expone versiones, credenciales ni detalles internos.

---

## 11. Validaciones y manejo de errores

### 11.1. Cuatro niveles de validación

| Nivel | Dónde | Qué valida | Ejemplo |
|---|---|---|---|
| Entrada | `validators/` + `validate` middleware | Tipos, formato, longitud, enums, campos requeridos | `durationMinutes` entero |
| Dominio | `services/` + `domain/rules/` | Reglas del negocio | Duración múltiplo de 30, fin ≤ 17:30 |
| Persistencia | MySQL | FKs, UNIQUE, CHECK, NOT NULL | `chk_appointments_duration` |
| Autorización | `authenticate`, `authorize`, servicios | Token, rol, ownership | Cliente no accede a mascota ajena |

**Regla:** la validación de entrada no reemplaza la de dominio; la de dominio no reemplaza la de persistencia; y ninguna reemplaza la autorización.

### 11.2. Validación con Zod

Ejemplo de esquema de creación de turno:

```js
import { z } from 'zod';

export const createAppointmentSchema = z.object({
  petId: z.coerce.number().int().positive(),
  veterinarianId: z.coerce.number().int().positive(),
  treatmentId: z.coerce.number().int().positive().nullable().optional(),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointmentTime: z.string().regex(/^\d{2}:(00|30)$/),
  durationMinutes: z.coerce.number().int().min(30).max(510)
    .refine((v) => v % 30 === 0, 'La duración debe ser múltiplo de 30.').default(30),
  reason: z.string().trim().min(1).max(255),
  amount: z.coerce.number().min(0).optional(),
  notes: z.string().max(2000).nullable().optional(),
  status: z.enum(['pending', 'confirmed']).optional(),
}).strict();
```

El middleware `validate` transforma los errores de Zod a `422 VALIDATION_ERROR` con `details[].field` y `details[].message`.

### 11.3. Formato uniforme de error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Los datos proporcionados no son válidos.",
    "details": [
      { "field": "durationMinutes", "message": "La duración debe ser múltiplo de 30." }
    ],
    "requestId": "b1e2c3d4-..."
  }
}
```

### 11.4. Catálogo de errores

| HTTP | code | Mensaje base | Cuándo |
|---|---|---|---|
| `400` | `INVALID_JSON` | El cuerpo JSON no es válido. | JSON malformado |
| `400` | `INVALID_PATH_PARAM` | El identificador no es válido. | ID no numérico/≤ 0 |
| `401` | `UNAUTHORIZED` | Falta el token de autenticación. | Sin header Bearer |
| `401` | `INVALID_TOKEN` | El token no es válido. | Firma/audiencia/emisor |
| `401` | `TOKEN_EXPIRED` | El token expiró. | `exp` vencido |
| `403` | `FORBIDDEN` | No tenés permisos para esta operación. | Rol insuficiente |
| `403` | `ACCOUNT_DISABLED` | Tu cuenta está desactivada. | `users.active=false` |
| `404` | `PROFILE_NOT_FOUND` | No existe un perfil para esta cuenta. | Sin fila en `users` |
| `404` | `NOT_FOUND` | El recurso no existe. | Genérico |
| `404` | `PET_NOT_FOUND` | La mascota no existe. | ID inválido/ajeno |
| `404` | `VETERINARIAN_NOT_FOUND` | El veterinario no existe. | ID inválido/inactivo |
| `404` | `APPOINTMENT_NOT_FOUND` | El turno no existe. | ID inválido/ajeno |
| `404` | `TREATMENT_NOT_FOUND` | El tratamiento no existe. | ID inválido/ajeno |
| `404` | `PAYMENT_NOT_FOUND` | El pago no existe. | ID inválido/ajeno |
| `404` | `OWNER_NOT_FOUND` | El dueño no existe. | `ownerId` inválido |
| `404` | `PHOTO_NOT_FOUND` | La mascota no tiene foto. | `photo_data IS NULL` |
| `409` | `DUPLICATE_EMAIL` | Ya existe un usuario con ese email. | UNIQUE email |
| `409` | `DUPLICATE_FIREBASE_UID` | Ya existe un perfil para esa cuenta. | UNIQUE uid |
| `409` | `FIREBASE_USER_EXISTS` | La cuenta de Firebase ya existe. | Admin create |
| `409` | `SLOT_OVERLAP` | El horario ya está ocupado. | Solapamiento |
| `409` | `INVALID_STATE_TRANSITION` | El cambio de estado no está permitido. | Transición inválida |
| `409` | `APPOINTMENT_HAS_PAYMENTS` | No se puede cancelar un turno con pagos. | Pagos existentes |
| `409` | `APPOINTMENT_CANCELLED` | El turno está cancelado. | Pago/cambio sobre cancelado |
| `409` | `CANCELLATION_NOT_ALLOWED` | El cliente no puede cancelar un turno ya iniciado. | Cancelación tardía |
| `409` | `AMOUNT_BELOW_PAID` | El importe no puede ser menor a lo ya pagado. | PATCH/PUT appointment |
| `409` | `PAYMENT_EXCEEDS_BALANCE` | El pago supera el saldo del turno. | Suma > amount |
| `409` | `TREATMENT_SESSIONS_EXCEEDED` | Se superó el total de sesiones. | Sesiones > total |
| `409` | `TREATMENT_NOT_ACTIVE` | El tratamiento no está activo. | Sesión sobre tratamiento cerrado |
| `409` | `TOTAL_SESSIONS_TOO_LOW` | El total no puede ser menor a las sesiones ya agendadas. | PUT treatment |
| `409` | `LAST_ADMIN` | No se puede desactivar al último administrador. | Regla de integridad |
| `409` | `SELF_ROLE_CHANGE` | No podés cambiar tu propio rol. | Admin |
| `409` | `PET_HAS_FUTURE_APPOINTMENTS` | La mascota tiene turnos futuros. | DELETE pet |
| `413` | `PHOTO_TOO_LARGE` | La foto supera 1 MB. | Subida de foto |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | La foto debe ser JPEG. | Subida de foto |
| `422` | `VALIDATION_ERROR` | Los datos proporcionados no son válidos. | Zod/dominio |
| `422` | `UNKNOWN_FIELD` | Se envió un campo no permitido. | `.strict()` |
| `422` | `FORBIDDEN_FIELD` | El campo no está permitido para tu rol. | Client envía amount/status |
| `422` | `INVALID_DATE` | La fecha no es válida. | Formato/rango |
| `422` | `PAST_DATE_NOT_ALLOWED` | No se permiten fechas pasadas. | Cliente |
| `422` | `INVALID_TIME` | La hora debe estar en bloques de 30 minutos. | Grilla |
| `422` | `INVALID_DURATION` | La duración debe ser múltiplo de 30 entre 30 y 510. | Duración |
| `422` | `OUT_OF_SCHEDULE` | El turno no puede terminar después de las 17:30. | Fin |
| `422` | `INVALID_AMOUNT` | El importe debe ser mayor o igual a 0. | Monto |
| `422` | `INVALID_METHOD` | El medio de pago no es válido. | Enum |
| `422` | `INVALID_TOTAL_SESSIONS` | El total de sesiones debe ser mayor que cero. | Treatment |
| `422` | `INVALID_OWNER` | El dueño debe ser un cliente activo. | Pet |
| `422` | `INVALID_VETERINARIAN` | El veterinario debe estar activo. | Appointment, Treatment |
| `422` | `TREATMENT_REQUIRED` | El veterinario debe indicar un tratamiento propio. | POST appointment |
| `422` | `TREATMENT_MISMATCH` | El tratamiento no corresponde a la mascota/veterinario. | Sesión |
| `422` | `NOTES_REQUIRED` | El veterinario debe registrar notas para completar. | PATCH appointment |
| `422` | `INACTIVE_PET` | La mascota está inactiva. | POST/PUT appointment |
| `422` | `INVALID_BIRTH_DATE` | La fecha de nacimiento no puede ser futura. | Pet |
| `422` | `INVALID_WEIGHT` | El peso debe ser mayor que cero. | Pet |
| `422` | `INVALID_IMAGE` | La imagen no es válida o está corrupta. | Magic bytes/dimensiones |
| `422` | `INVALID_ENUM` | El valor no pertenece al conjunto permitido. | Species/sex/status |
| `422` | `EMAIL_IMMUTABLE` | El email no se modifica desde la API. | PATCH user |
| `422` | `OWNER_IMMUTABLE` | El dueño de la mascota no se modifica. | PATCH pet |
| `500` | `INTERNAL_ERROR` | Ocurrió un error inesperado. | No controlado |
| `502` | `FIREBASE_ERROR` | Error al comunicarse con Firebase. | Admin SDK |
| `503` | `SERVICE_UNAVAILABLE` | El servicio no está disponible. | DB/Firebase caído |

### 11.5. Middleware central de errores

```js
// middlewares/error-handler.js
export function errorHandler(err, req, res, next) {
  const requestId = req.id;
  const isProd = process.env.NODE_ENV === 'production';

  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON', message: 'El cuerpo JSON no es válido.', requestId },
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE', message: 'El recurso ya existe.', requestId },
    });
  }

  const status = err.status ?? 500;
  const code = err.code ?? 'INTERNAL_ERROR';
  const message = status >= 500 && isProd
    ? 'Ocurrió un error inesperado.'
    : err.message;

  req.log?.error({ err, requestId, status, code });
  return res.status(status).json({
    success: false,
    error: { code, message, details: err.details, requestId },
  });
}
```

### 11.6. Mapeo de errores de MySQL

| Error MySQL | HTTP | code |
|---|---|---|
| `ER_DUP_ENTRY` | `409` | `DUPLICATE` / específico |
| `ER_NO_REFERENCED_ROW_2` | `422` | `INVALID_REFERENCE` |
| `ER_ROW_IS_REFERENCED_2` | `409` | `RESOURCE_IN_USE` |
| `ER_CHECK_CONSTRAINT_VIOLATED` | `422` | `CHECK_CONSTRAINT` |
| `ER_LOCK_WAIT_TIMEOUT` | `409` | `CONCURRENCY_CONFLICT` |
| `ER_LOCK_DEADLOCK` | `409` | `CONCURRENCY_CONFLICT` |
| `ECONNREFUSED` / `ETIMEDOUT` | `503` | `SERVICE_UNAVAILABLE` |

Los deadlocks se reintentan hasta 2 veces con backoff corto antes de devolver `409`.

### 11.7. 404 de rutas y métodos

- Ruta desconocida: `404 NOT_FOUND_ROUTE`.
- Método no permitido en una ruta existente: `405 METHOD_NOT_ALLOWED` con header `Allow`.
- No se devuelve HTML de Express.

---

## 12. Persistencia y base de datos

### 12.1. Motor y esquema

- **Motor:** MySQL 8.0.16+ (el equipo usa MySQL 9.1.0 de WAMP).
- **Engine:** InnoDB.
- **Charset:** `utf8mb4`, collation `utf8mb4_unicode_ci`.
- **Base:** `patasana`.
- **Script canónico:** `backend/script.sql`. No usar el `script.sql` del Parcial 2 (esquema incompatible: `roles`, `password_hash`, IDs `INT`, sin `firebase_uid` y sin `duration_minutes`).
- **Bases existentes:** `script.sql` usa `CREATE TABLE IF NOT EXISTS`; si la base `patasana` ya fue creada con otro esquema, ejecutar el script no la convierte. Hay que recrearla o aplicar una migración explícita.
- **Historial:** no tiene tabla; se deriva.

### 12.2. Tablas

#### `users`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK, autoincremental |
| `firebase_uid` | `VARCHAR(128)` | NULL, UNIQUE; mobile |
| `password_hash` | `VARCHAR(255)` | NULL; web, bcrypt |
| `first_name` | `VARCHAR(100)` | NOT NULL |
| `last_name` | `VARCHAR(100)` | NOT NULL |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE |
| `email_verified` | `BOOLEAN` | NOT NULL, default FALSE |
| `phone` | `VARCHAR(30)` | NULL |
| `role` | `ENUM(...)` | NOT NULL, default `client` |
| `active` | `BOOLEAN` | NOT NULL, default TRUE |
| `created_at` | `TIMESTAMP` | default CURRENT_TIMESTAMP |
| `updated_at` | `TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

El usuario debe tener `password_hash` o `firebase_uid`. El CHECK `chk_users_auth_method` lo exige. Un usuario puede tener ambos.

#### `auth_tokens`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK |
| `user_id` | `BIGINT UNSIGNED` | FK `users.id`, ON DELETE CASCADE |
| `jti` | `CHAR(36)` | NOT NULL, UNIQUE |
| `token_hash` | `CHAR(64)` | NOT NULL, UNIQUE; SHA-256 |
| `token_type` | `ENUM('access','refresh')` | default `access` |
| `expires_at` | `DATETIME` | NOT NULL |
| `revoked_at` | `DATETIME` | NULL |
| `created_at` | `TIMESTAMP` | default CURRENT_TIMESTAMP |
| `last_used_at` | `DATETIME` | NULL |
| `user_agent` | `VARCHAR(255)` | NULL |
| `ip` | `VARCHAR(45)` | NULL |

Solo se guardan sesiones web. Los Firebase ID Tokens mobile no se almacenan.

#### `pets`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK |
| `owner_id` | `BIGINT UNSIGNED` | FK `users.id`, ON DELETE RESTRICT |
| `name` | `VARCHAR(100)` | NOT NULL |
| `species` | `VARCHAR(50)` | NOT NULL |
| `breed` | `VARCHAR(100)` | NULL |
| `sex` | `ENUM('male','female','unknown')` | NOT NULL, default `unknown` |
| `birth_date` | `DATE` | NULL |
| `weight` | `DECIMAL(6,2)` | NULL, CHECK `> 0` |
| `active` | `BOOLEAN` | NOT NULL, default TRUE |
| `photo_data` | `MEDIUMBLOB` | NULL; JPEG binario; máximo 1 MB |
| `photo_mime` | `VARCHAR(50)` | NULL; `image/jpeg` |
| `photo_size` | `INT UNSIGNED` | NULL; 1–1.048.576 bytes |
| `photo_sha256` | `CHAR(64) CHARACTER SET ascii COLLATE ascii_bin` | NULL; SHA-256 hexadecimal |
| `photo_updated_at` | `TIMESTAMP` | NULL; se setea solo al subir/borrar la foto |
| `created_at` | `TIMESTAMP` | default CURRENT_TIMESTAMP |
| `updated_at` | `TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

**Foto de mascota:** se guarda en la misma fila para simplificar el alcance. `photo_data` no se selecciona en listados; se lee solo en `GET /api/pets/:id/photo`.

```sql
CONSTRAINT chk_pets_photo_consistency CHECK (
    (
        photo_data IS NULL
        AND photo_mime IS NULL
        AND photo_size IS NULL
        AND photo_sha256 IS NULL
        AND photo_updated_at IS NULL
    )
    OR
    (
        photo_data IS NOT NULL
        AND photo_mime = 'image/jpeg'
        AND photo_size BETWEEN 1 AND 1048576
        AND photo_sha256 IS NOT NULL
        AND CHAR_LENGTH(photo_sha256) = 64
        AND photo_updated_at IS NOT NULL
    )
)
```

#### `treatments`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK |
| `pet_id` | `BIGINT UNSIGNED` | FK `pets.id` |
| `veterinarian_id` | `BIGINT UNSIGNED` | FK `users.id` |
| `name` | `VARCHAR(150)` | NOT NULL |
| `notes` | `TEXT` | NULL |
| `total_sessions` | `INT UNSIGNED` | NOT NULL, CHECK `> 0` |
| `start_date` | `DATE` | NOT NULL |
| `status` | `ENUM('active','completed','cancelled')` | NOT NULL, default `active` |
| `created_at` / `updated_at` | `TIMESTAMP` | — |

#### `appointments`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK |
| `pet_id` | `BIGINT UNSIGNED` | FK `pets.id` |
| `veterinarian_id` | `BIGINT UNSIGNED` | FK `users.id` |
| `treatment_id` | `BIGINT UNSIGNED` | FK `treatments.id`, NULL |
| `appointment_date` | `DATE` | NOT NULL |
| `appointment_time` | `TIME` | NOT NULL |
| `duration_minutes` | `SMALLINT UNSIGNED` | NOT NULL, default 30 |
| `reason` | `VARCHAR(255)` | NOT NULL |
| `status` | `ENUM('pending','confirmed','completed','cancelled')` | NOT NULL, default `pending` |
| `amount` | `DECIMAL(10,2)` | NOT NULL, default 0 |
| `notes` | `TEXT` | NULL |
| `created_at` / `updated_at` | `TIMESTAMP` | — |

**CHECKs relevantes:**

```sql
CONSTRAINT chk_appointments_amount CHECK (amount >= 0),
CONSTRAINT chk_appointments_duration CHECK (
    duration_minutes BETWEEN 30 AND 510
    AND MOD(duration_minutes, 30) = 0
),
CONSTRAINT chk_appointments_schedule CHECK (
    TIME_TO_SEC(appointment_time) BETWEEN 32400 AND 63000
    AND SECOND(appointment_time) = 0
    AND MINUTE(appointment_time) IN (0, 30)
    AND TIME_TO_SEC(appointment_time) + (duration_minutes * 60) <= 63000
)
```

**Lectura correcta de la regla:** el inicio mínimo es 09:00; el fin máximo es 17:30; el inicio debe estar en `HH:00`/`HH:30`; la duración debe ser múltiplo de 30. Por eso, para 30 minutos el último inicio válido es **17:00**, no 17:30. La UI actual que ofrece 17:30 como inicio está equivocada y debe corregirse.

#### `payments`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK |
| `appointment_id` | `BIGINT UNSIGNED` | FK `appointments.id` |
| `amount` | `DECIMAL(10,2)` | NOT NULL, CHECK `> 0` |
| `method` | `ENUM('cash','transfer','card')` | NOT NULL |
| `payment_date` | `DATETIME` | NOT NULL, default CURRENT_TIMESTAMP |
| `registered_by_id` | `BIGINT UNSIGNED` | FK `users.id` |
| `created_at` / `updated_at` | `TIMESTAMP` | — |

### 12.3. Índices

| Índice | Tabla | Uso |
|---|---|---|
| `uq_users_firebase_uid` | users | Autenticación |
| `uq_users_email` | users | Unicidad |
| `idx_pets_owner_id` | pets | Mascotas por dueño |
| `idx_pets_active` | pets | Filtros |
| `idx_treatments_pet_id` | treatments | Tratamientos por mascota |
| `idx_treatments_veterinarian_id` | treatments | Agenda del vet |
| `idx_treatments_status` | treatments | Filtros |
| `idx_appointments_vet_schedule` | appointments | Disponibilidad y solapamiento |
| `idx_appointments_pet_id` | appointments | Turnos por mascota |
| `idx_appointments_treatment_id` | appointments | Sesiones |
| `idx_appointments_status_date` | appointments | Agenda/reportes |
| `idx_payments_appointment_id` | payments | Saldo |
| `idx_payments_payment_date` | payments | Reportes |
| `idx_payments_registered_by_id` | payments | Trazabilidad |

**Índices propuestos adicionales:**

```sql
CREATE INDEX idx_users_role_active ON users(role, active);
CREATE INDEX idx_pets_owner_active ON pets(owner_id, active);
```

### 12.4. Transacciones y concurrencia

#### 12.4.1. Creación de turno

```sql
START TRANSACTION;

SELECT id
  FROM users
 WHERE id = :veterinarianId
   AND role = 'veterinarian'
   AND active = 1
 FOR UPDATE;

SELECT id
  FROM appointments
 WHERE veterinarian_id = :veterinarianId
   AND appointment_date = :date
   AND status <> 'cancelled'
   AND TIME_TO_SEC(appointment_time) < :newEndSeconds
   AND TIME_TO_SEC(appointment_time) + duration_minutes * 60 > :newStartSeconds
 FOR UPDATE;

-- Si hay filas: ROLLBACK -> 409 SLOT_OVERLAP
INSERT INTO appointments (...);
COMMIT;
```

**¿Por qué bloquear `users`?** La consulta de solapamiento puede no encontrar filas y, aun así, dos transacciones simultáneas podrían insertar turnos que se cruzan. Bloquear la fila del veterinario serializa las reservas de ese veterinario y elimina la carrera. El índice `(veterinarian_id, appointment_date, appointment_time)` sigue siendo necesario para el rendimiento de la consulta.

**Aislamiento:** `REPEATABLE READ` (default de InnoDB). Se documenta el uso de `FOR UPDATE` y el reintento ante deadlock.

#### 12.4.2. Reprogramación

Se repite el bloqueo y la consulta de solapamiento, agregando `AND id <> :appointmentId` para no comparar el turno consigo mismo.

#### 12.4.3. Eliminación de tratamiento

```sql
START TRANSACTION;

SELECT id
  FROM treatments
 WHERE id = :treatmentId
 FOR UPDATE;

DELETE p
  FROM payments p
 INNER JOIN appointments a ON a.id = p.appointment_id
 WHERE a.treatment_id = :treatmentId;

DELETE FROM appointments
 WHERE treatment_id = :treatmentId;

DELETE FROM treatments
 WHERE id = :treatmentId;

COMMIT;
```

El orden respeta las FKs: pagos, turnos y tratamiento.

#### 12.4.4. Cierre de sesión

```sql
START TRANSACTION;

UPDATE appointments
   SET status = 'completed', notes = :notes
 WHERE id = :appointmentId;

COMMIT;
```

Completar una sesión **no** modifica automáticamente el estado del tratamiento. El cierre del tratamiento será una funcionalidad separada.

#### 12.4.5. Pago

```sql
START TRANSACTION;

SELECT id, amount, status
  FROM appointments
 WHERE id = :appointmentId
 FOR UPDATE;

SELECT COALESCE(SUM(amount), 0) AS paid
  FROM payments
 WHERE appointment_id = :appointmentId;

-- Si status = 'cancelled' -> ROLLBACK 409 APPOINTMENT_CANCELLED
-- Si paid + :amount > appointments.amount -> ROLLBACK 409 PAYMENT_EXCEEDS_BALANCE

INSERT INTO payments (...);
COMMIT;
```

#### 12.4.6. Alta de usuario (Firebase + MySQL)

No es una transacción de MySQL. El flujo es una **saga**:

1. Crear usuario en Firebase.
2. Insertar perfil en MySQL.
3. Si el insert falla, eliminar el usuario de Firebase (best effort).
4. Si la compensación falla, registrar el UID huérfano para revisión administrativa.

#### 12.4.7. Actualización de foto

La foto se guarda en una sola fila. No se necesita una transacción multi-tabla.

```sql
UPDATE pets
SET photo_data = ?,
    photo_mime = 'image/jpeg',
    photo_size = ?,
    photo_sha256 = ?,
    photo_updated_at = UTC_TIMESTAMP()
WHERE id = ?;
```

- Antes del `UPDATE`, comparar el hash nuevo con `photo_sha256`. Si es igual, no escribir.
- `photo_updated_at` no usa `ON UPDATE CURRENT_TIMESTAMP`. Se setea solo en la subida y en el borrado.
- Dos subidas concurrentes a la misma mascota: gana la última escritura. El `ETag` cambia y los clientes refrescan.
- Borrado:

```sql
UPDATE pets
SET photo_data = NULL,
    photo_mime = NULL,
    photo_size = NULL,
    photo_sha256 = NULL,
    photo_updated_at = NULL
WHERE id = ?;
```

#### 12.4.8. Eliminación de turno

```sql
START TRANSACTION;

SELECT id, veterinarian_id
  FROM appointments
 WHERE id = :appointmentId
 FOR UPDATE;

DELETE FROM payments
 WHERE appointment_id = :appointmentId;

DELETE FROM appointments
 WHERE id = :appointmentId;

COMMIT;
```

El orden respeta la FK de `payments` hacia `appointments`. No se modifica el tratamiento asociado.

### 12.5. Algoritmo de disponibilidad

```text
Entrada: veterinarianId, date, durationMinutes

1. Validar veterinario activo y rol veterinarian.
2. Validar date y durationMinutes.
3. Consultar intervalos ocupados:
   SELECT appointment_time, duration_minutes
   FROM appointments
   WHERE veterinarian_id = ?
     AND appointment_date = ?
     AND status <> 'cancelled';
4. Convertir cada turno a [inicio, inicio + duración).
5. Para start desde 09:00 hasta (17:30 - durationMinutes), paso 30:
     si [start, start + duration) no se superpone con ningún ocupado:
        agregar start a slots.
6. Para clientes, excluir fechas pasadas y los inicios de hoy que ya pasaron.
7. Devolver slots y busy (solo horas).
```

**Complejidad:** O(n) por fecha, con n turnos del veterinario. El índice de agenda hace la consulta eficiente.

### 12.6. Cálculo de saldo

```sql
SELECT
  a.id,
  a.amount AS billed,
  COALESCE(SUM(p.amount), 0) AS paid,
  a.amount - COALESCE(SUM(p.amount), 0) AS balance
FROM appointments a
LEFT JOIN payments p ON p.appointment_id = a.id
WHERE a.id = ?
GROUP BY a.id, a.amount;
```

El saldo no se almacena. Se calcula en cada consulta para evitar desincronización.

### 12.7. Migraciones y seed

- **Baseline:** `script.sql` crea la base y las tablas.
- **Migraciones futuras:** `db/migrations/NNN_descripcion.sql`, aplicadas con un runner simple (`scripts/db-setup.js`) o manualmente en Workbench.
- **Migración ya prevista:** los `ALTER TABLE` comentados en `script.sql` para agregar `duration_minutes` a una base existente.
- **Migración de foto en `pets`:** columnas `photo_*` y CHECK de consistencia. El bloque está comentado en `script.sql` para bases existentes. No se crea una tabla nueva.
- **Migración de autenticación:** `users.firebase_uid` nullable, `password_hash`, `email_verified` y tabla `auth_tokens`. El bloque está comentado en `script.sql` para bases existentes.

```sql
ALTER TABLE pets
  ADD COLUMN photo_data MEDIUMBLOB NULL
      COMMENT 'JPEG binario de la foto; máximo 1 MB'
      AFTER active,
  ADD COLUMN photo_mime VARCHAR(50) NULL AFTER photo_data,
  ADD COLUMN photo_size INT UNSIGNED NULL AFTER photo_mime,
  ADD COLUMN photo_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL
      AFTER photo_size,
  ADD COLUMN photo_updated_at TIMESTAMP NULL DEFAULT NULL AFTER photo_sha256,
  ADD CONSTRAINT chk_pets_photo_consistency CHECK (
      (photo_data IS NULL AND photo_mime IS NULL AND photo_size IS NULL
       AND photo_sha256 IS NULL AND photo_updated_at IS NULL)
      OR
      (photo_data IS NOT NULL AND photo_mime = 'image/jpeg'
       AND photo_size BETWEEN 1 AND 1048576
       AND photo_sha256 IS NOT NULL AND CHAR_LENGTH(photo_sha256) = 64
       AND photo_updated_at IS NOT NULL)
  );
```

- **Seed demo:** `scripts/seed-demo.js` (propuesto) crea usuarios en Firebase y datos MySQL. No se ejecuta en producción.
- **Reset local:** un script `db/reset.sql` con `DROP DATABASE` es útil en desarrollo, pero debe estar claramente marcado como destructivo y nunca ejecutarse en producción.

### 12.8. Usuario de base de datos para la API

No usar `root` de WAMP. Crear un usuario con permisos mínimos:

```sql
CREATE USER 'patasana_app'@'localhost' IDENTIFIED BY '<password-segura>';
GRANT SELECT, INSERT, UPDATE, DELETE ON patasana.* TO 'patasana_app'@'localhost';
FLUSH PRIVILEGES;
```

La API no necesita `CREATE`, `ALTER`, `DROP` ni permisos globales. Las migraciones se ejecutan con un usuario administrador separado.

---

## 13. Integraciones y servicios externos

### 13.1. Firebase Authentication / Admin SDK

| Aspecto | Definición |
|---|---|
| Propósito | Identidad, credenciales, ID Token, alta administrativa, desactivación, reset |
| Protocolo | HTTPS / SDK |
| Datos enviados | Token en verificación; email/rol en alta; `disabled` en desactivación |
| Datos recibidos | `uid`, email, claims estándar |
| Autenticación | Service account de Firebase Admin |
| Errores | `auth/invalid-id-token`, `auth/user-not-found`, `auth/email-already-exists` |
| Timeout | Configurar timeout de red del SDK; si falla, `503`/`502` |
| Reintentos | Lecturas de token: reintento limitado; altas: no reintentar a ciegas para evitar duplicados |
| Seguridad | Service account fuera de Git; no se registran tokens |

**Comportamiento si Firebase no está disponible:** los endpoints que solo leen MySQL y no verifican token nuevo podrían seguir operando durante la vigencia de tokens ya verificados en caché, pero `authenticate` depende de `verifyIdToken`. Si Firebase no responde, se devuelve `503 SERVICE_UNAVAILABLE` y no se autoriza. Es preferible denegar que aceptar identidades no verificadas.

### 13.2. Firestore

| Aspecto | Definición |
|---|---|
| Propósito | Preferencias y notificaciones complementarias |
| Protocolo | SDK cliente / Admin SDK |
| Datos | `users/{uid}/preferences`, notificaciones |
| Autenticación | Firebase Auth del cliente; Admin SDK para backend |
| Errores | `permission-denied`, `unavailable` |
| Timeout | SDK cliente |
| Reintentos | SDK de Firestore |
| Seguridad | Reglas por UID; no datos de dominio |

La API **no** expone endpoints de Firestore en esta versión. Si en el futuro se implementan notificaciones, el backend puede escribir con Admin SDK y el cliente solo leer.

### 13.3. MySQL

| Aspecto | Definición |
|---|---|
| Propósito | Fuente de verdad del dominio |
| Protocolo | TCP local |
| Pool | `mysql2/promise`, `connectionLimit: 10`, `waitForConnections: true` |
| Transacciones | `BEGIN/COMMIT/ROLLBACK` explícitos |
| Timeouts | `connectTimeout` y timeouts de query |
| Errores | Mapeo de códigos MySQL a errores de API |
| Seguridad | Usuario con permisos mínimos; consultas parametrizadas |

### 13.4. Servicios no integrados

No se integran pasarelas de pago, laboratorios, email transaccional propio ni almacenamiento externo de archivos. Firebase envía los emails de reset. La foto de mascota se guarda en MySQL y se sirve por la API; no se sube a Firebase Storage, S3 ni filesystem.

---

## 14. Requisitos no funcionales

| Categoría | Requisito / decisión |
|---|---|
| Rendimiento | Consultas indexadas, paginación, evitar N+1 con `JOIN`; el BLOB de foto se lee solo en `GET /pets/:id/photo`; no se fijan SLA numéricos en el alcance académico |
| Escalabilidad | API stateless; se puede escalar horizontalmente; MySQL es el límite principal. Si las fotos crecen, se migra a Storage detrás del mismo endpoint |
| Mantenibilidad | Capas explícitas, DTOs centralizados, reglas de dominio puras, lint/format |
| Modularidad | Un módulo por recurso; servicios y repositorios separados |
| Seguridad | JWT web, Firebase mobile, roles en MySQL, ownership, Helmet, CORS, CSRF, SQL parametrizado y validación de imágenes |
| Disponibilidad | Health check, graceful shutdown, pool de conexiones, manejo de errores |
| Consistencia | Transacciones en turnos, tratamientos y pagos; bloqueo de agenda; foto en una sola fila |
| Observabilidad | Request ID, logs estructurados, errores correlacionados, sin PII/tokens |
| Logging | `pino-http`; redacción de `authorization`, `password`, `token` |
| Trazabilidad | `registered_by_id` en pagos; timestamps; request ID |
| Testing | Unitarios, integración, API, auth, autorización, concurrencia |
| Configuración | `.env` por ambiente; `.env.example` sin secretos |
| Portabilidad | Node 22 LTS; no Docker; MySQL local |
| Idioma | Mensajes de API en español; códigos internos en inglés |

**Criterios concretos adoptados:**

- Body JSON máximo: 100 KB.
- Foto multipart máxima: 1 MB (1.048.576 bytes).
- Dimensiones máximas de foto: 4096 px por lado.
- Paginación: 20 por defecto, 100 máximo.
- Pool MySQL: 10 conexiones.
- Reintentos de deadlock: 2.
- Timeout de request: configurable; se recomienda 15 s para la demo local.

---

## 15. Testing y calidad

### 15.1. Herramientas

- **Unitarios/integración:** `node:test` (built-in) + `assert`.
- **HTTP:** `supertest`.
- **Cobertura:** `c8` (opcional).
- **Base de datos de test:** `patasana_test`, creada desde `script.sql`.
- **Firebase:** se inyecta un verificador falso en tests; no se llama a Firebase real.

### 15.2. Matriz de pruebas

| Módulo | Escenario | Resultado esperado |
|---|---|---|
| Auth | Sin token | `401 UNAUTHORIZED` |
| Auth | Token inválido/expirado | `401 INVALID_TOKEN`/`TOKEN_EXPIRED` |
| Auth | Usuario inactivo | `403 ACCOUNT_DISABLED` |
| Auth | Registro idempotente | Segundo POST devuelve `200` y no duplica |
| Auth | Email duplicado con otro UID | `409 DUPLICATE_EMAIL` |
| Users | Receptionist lista usuarios | Solo clientes |
| Users | Cliente intenta listar usuarios | `403 FORBIDDEN` |
| Users | Admin degrada último admin | `409 LAST_ADMIN` |
| Users | Admin se cambia su rol | `409 SELF_ROLE_CHANGE` |
| Pets | Cliente crea mascota para otro | `422`/`403` |
| Pets | Cliente lee mascota ajena | `404 NOT_FOUND` |
| Pets | DELETE con turno futuro | `409 PET_HAS_FUTURE_APPOINTMENTS` |
| Pets | DELETE sin turnos | `204`, `active=false` |
| Pets | Subir JPEG válido de 180 KB | `200`, `photo_*` completos y hash correcto |
| Pets | Descargar foto propia | `200`, bytes idénticos y `ETag` |
| Pets | Descargar con `If-None-Match` | `304`, sin body |
| Pets | Descargar foto ajena | `404 NOT_FOUND` |
| Pets | Subir foto como otro cliente | `403 FORBIDDEN` |
| Pets | Subir 2 MB | `413 PHOTO_TOO_LARGE` |
| Pets | Subir archivo falso `.jpg` | `422 INVALID_IMAGE` |
| Pets | Subir SVG/GIF | `415 UNSUPPORTED_MEDIA_TYPE` |
| Pets | Reemplazar foto | nuevo `photo_sha256` y `ETag` |
| Pets | Eliminar foto | `204`, luego `404 PHOTO_NOT_FOUND` |
| Pets | Listar mascotas con foto | payload sin `photo_data` |
| Availability | Fecha con turnos | Slots libres correctos |
| Availability | Turno de 60 min | No ofrece inicio que termine después de 17:30 |
| Availability | Fecha pasada como cliente | `422 PAST_DATE_NOT_ALLOWED` |
| Appointments | Crear turno válido | `201` |
| Appointments | Solapamiento exacto | `409 SLOT_OVERLAP` |
| Appointments | Solapamiento parcial (09:00 60 min vs 09:30) | `409 SLOT_OVERLAP` |
| Appointments | Dos POST concurrentes al mismo slot | Uno `201`, otro `409` |
| Appointments | Cancelado no bloquea | Se puede reservar el mismo horario |
| Appointments | Cliente envía amount/status/notes | `422 FORBIDDEN_FIELD` |
| Appointments | Staff envía notes | `201`/`200` con notas guardadas |
| Appointments | Vet completa sin notas | `422 NOTES_REQUIRED` |
| Appointments | Vet completa con notas | `200`, estado `completed` |
| Appointments | Recepción intenta completar | `422 FORBIDDEN_FIELD` |
| Appointments | Cliente cancela antes del inicio | `200`, estado `cancelled` |
| Appointments | Cliente cancela después del inicio | `409 CANCELLATION_NOT_ALLOWED` |
| Appointments | Cancelar con pagos | `409 APPOINTMENT_HAS_PAYMENTS` |
| Appointments | Bajar importe bajo lo pagado | `409 AMOUNT_BELOW_PAID` |
| Appointments | `PUT` completo | `200`, datos reemplazados |
| Appointments | `DELETE` con pagos | `204`, pagos y turno eliminados |
| Appointments | Completar sesión | El tratamiento no cambia de estado |
| Treatments | Crear con total 0 | `422 INVALID_TOTAL_SESSIONS` |
| Treatments | Bajar total por debajo de sesiones | `409 TOTAL_SESSIONS_TOO_LOW` |
| Treatments | `PUT` completo | `200`; datos y estado actualizados |
| Treatments | `PUT` con `status=cancelled` | `422`; usar `DELETE` |
| Treatments | Veterinario edita tratamiento ajeno | `404` |
| Treatments | Eliminar tratamiento con sesiones y pagos | `204`; se borran pagos, turnos y tratamiento |
| Treatments | Eliminar tratamiento sin sesiones | `204` |
| Payments | Pago parcial | `201`, saldo actualizado |
| Payments | Pago que supera saldo | `409 PAYMENT_EXCEEDS_BALANCE` |
| Payments | Pago sobre cancelado | `409 APPOINTMENT_CANCELLED` |
| Payments | Cliente intenta pagar | `403 FORBIDDEN` |
| Reports | Rango inválido | `422 INVALID_DATE` |
| Reports | Balance | `billed - paid` coherente |
| Errors | JSON malformado | `400 INVALID_JSON` |
| Errors | Ruta inexistente | `404 NOT_FOUND_ROUTE` |
| Errors | Error inesperado | `500` sin stack en producción |
| DB | CHECK de duración | Inserción inválida rechazada |
| DB | FK de mascota | Inserción con owner inexistente rechazada |
| DB | UNIQUE email | Duplicado rechazado |

### 15.3. Prueba de concurrencia

Pseudocódigo:

```js
const [a, b] = await Promise.all([
  request(app).post('/api/appointments').set(auth).send(payload),
  request(app).post('/api/appointments').set(auth).send(payload),
]);
assert.deepEqual([a.status, b.status].sort(), [201, 409]);
```

Se ejecuta contra una DB de test con el índice y el bloqueo reales. No se simula la transacción.

### 15.4. Criterios de aceptación

- Todos los endpoints JSON devuelven el envelope correcto; la descarga de foto devuelve binario.
- Los códigos HTTP coinciden con §8.4.
- Un cliente no puede acceder a recursos de otro.
- Un receptionist no puede listar usuarios privilegiados.
- Un vet no puede modificar tratamientos ajenos.
- Los solapamientos se rechazan bajo concurrencia.
- Los pagos no superan el importe del turno.
- El historial no duplica datos.
- La foto se sube, descarga, cachea con `ETag` y se borra.
- Los listados no incluyen `photo_data`.
- El health check detecta DB caída.
- Los tests de autenticación no llaman a Firebase real.

---

## 16. Configuración, ejecución local y operación

### 16.1. Requisitos previos

- Node.js 22 LTS (o 20.19+).
- npm.
- MySQL 8.0.16+ (local: 9.1.0 de WAMP).
- MySQL Workbench.
- Proyecto Firebase con Email/Password habilitado.
- Service account de Firebase.
- Git.

### 16.2. Variables de entorno

`.env.example` (sin secretos reales):

```dotenv
NODE_ENV=development
PORT=3000

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=patasana_app
DB_PASSWORD=
DB_NAME=patasana

JWT_ACCESS_TOKEN_SECRET=
JWT_ACCESS_TTL_SECONDS=900
JWT_ISSUER=patasana-web
JWT_AUDIENCE=patasana-api
BCRYPT_ROUNDS=12

COOKIE_SECURE=false
COOKIE_SAME_SITE=lax

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
# Alternativa recomendada en local:
# GOOGLE_APPLICATION_CREDENTIALS=C:\ruta\fuera\del\repo\service-account.json

CORS_ORIGIN=http://localhost:5173
DEFAULT_CONSULTATION_AMOUNT=10000
SLOT_MINUTES=30
OPENING_TIME=09:00
CLOSING_TIME=17:30
PHOTO_MAX_BYTES=1048576
PHOTO_MAX_DIMENSION=4096
TZ=America/Argentina/Buenos_Aires
```

**Seguridad:** `.env` y el service account nunca se commitean. Si se usa `FIREBASE_PRIVATE_KEY`, los saltos de línea se representan con `\n` y se reemplazan al cargar.

### 16.3. Puesta en marcha de MySQL

1. Iniciar WAMP y verificar que MySQL escuche.
2. Abrir `script.sql` en MySQL Workbench.
3. Ejecutar el script completo.
4. Verificar la base `patasana`, las 6 tablas, las columnas `photo_*` de `pets` y `auth_tokens`.
5. Crear el usuario `patasana_app` con permisos mínimos (§12.8).
6. El script crea el admin demo `admin@patasana.com` con contraseña `Admin1234`. Cambiarla en producción.

Comando alternativo (si `mysql` está en PATH):

```powershell
mysql -u root -p < script.sql
```

### 16.4. Puesta en marcha del backend

```powershell
cd C:\Users\marco\Desktop\FINAL_DIFILIPPO_PINERUA_VILCA\backend
npm install
Copy-Item .env.example .env
# completar .env con credenciales locales
npm run db:setup
npm run dev
```

Scripts esperados en `package.json`:

```json
{
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "db:setup": "node scripts/db-setup.js",
    "seed:demo": "node scripts/seed-demo.js",
    "test": "node --test",
    "test:coverage": "c8 node --test",
    "lint": "eslint src tests"
  }
}
```

Verificación:

```powershell
curl http://localhost:3000/api/health
```

### 16.5. Firebase

1. Crear/seleccionar el proyecto en Firebase Console.
2. Authentication → Sign-in method → habilitar Email/Password.
3. Project settings → Service accounts → generar clave privada.
4. Guardar el JSON fuera del repo y apuntar `GOOGLE_APPLICATION_CREDENTIALS`.
5. Registrar la app web para obtener `apiKey`, `authDomain`, `projectId`, etc.
6. Registrar la app Android y descargar `google-services.json`.
7. Configurar Firestore en modo producción y aplicar reglas de §9.13.
8. Agregar `localhost` a los dominios autorizados de Auth.

### 16.6. Web React

```powershell
cd C:\Users\marco\Desktop\PARCIAL2_DIFILIPPO_PINERUA_VILCA
npm install
Copy-Item .env.example .env
npm run dev
```

Para conectar con la API:

```dotenv
VITE_API_READY=true
VITE_API_URL=http://localhost:3000/api
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

Cambios necesarios en la web:

- Reemplazar el login mock/`POST /auth/login` por Firebase client SDK.
- Agregar `apiClient` con `Authorization: Bearer` y unwrap del envelope.
- Configurar proxy de Vite o base URL absoluta.
- Agregar `durationMinutes` a la agenda y corregir el slot de 17:30.
- No enviar `status`, `amount` ni `notes` desde el cliente al crear turnos.
- Agregar `POST /payments` en la UI de recepción/admin.
- Consumir disponibilidad en lugar de descargar todos los turnos.
- Agregar foto de mascota: input JPEG, compresión a 800 px/200 KB, `PUT /pets/:id/photo`.
- Mostrar la foto con `fetch` + Blob URL y `Authorization`; guardar caché por `photoSha256`.
- Enviar `DELETE /pets/:id/photo` cuando el usuario quite la foto.

### 16.7. Android

No existe proyecto PataSana. Cuando se cree:

- `BASE_URL = http://10.0.2.2:3000/api/`.
- `INTERNET` en `AndroidManifest.xml`.
- `android:usesCleartextTraffic="true"` en debug (o network security config).
- `google-services.json`.
- Retrofit + Gson/Moshi; Firebase Auth; Firestore solo preferencias/notificaciones; Glide.
- Login y registro mobile con Firebase Authentication en Java.
- Interceptor que agrega `Authorization: Bearer <Firebase ID Token>` desde `FirebaseAuth`.
- No usar `/api/auth/login` ni `/api/auth/register` de Express desde Android.
- `POST /api/auth/register-profile` para crear o vincular el perfil MySQL.
- Manejo de `401` con refresh de token.
- Subida de foto con `@Multipart @PUT("pets/{id}/photo")`.
- Visualización con `GlideUrl` y header `Authorization`; cache por `photoSha256`.
- No usar `pet_images` en Firestore para PataSana.
- Toasts y extras entre Activities.

### 16.8. Usuarios demo

Los mocks actuales tienen 4 usuarios con contraseña `123456`:

| Email | Rol | Nombre |
|---|---|---|
| `cliente@patasana.com` | `client` | Daniela Piñerua |
| `veterinario@patasana.com` | `veterinarian` | Marcos Di Filippo |
| `recepcion@patasana.com` | `receptionist` | Gianluca Vilca |
| `admin@patasana.com` | `admin` | Admin PataSana |

Para la demo con Firebase hay que crear esas cuentas y sus perfiles MySQL. El seed propuesto lo automatiza. **No son credenciales reales de producción.**

### 16.9. Operación y troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| `401 INVALID_TOKEN` | Token vencido o proyecto Firebase incorrecto | Refrescar token; verificar `projectId` |
| `403 ACCOUNT_DISABLED` | `users.active=false` | Reactivar en admin |
| `404 PROFILE_NOT_FOUND` | Cuenta Firebase sin perfil | Llamar `register-profile` |
| `409 SLOT_OVERLAP` | Horario ocupado | Refrescar disponibilidad |
| `503 SERVICE_UNAVAILABLE` | MySQL/Firebase caído | Ver health check/logs |
| CORS error | Origen no permitido | Agregar a `CORS_ORIGINS` |
| Android no conecta | `localhost` en emulador | Usar `10.0.2.2` |
| Android cleartext bloqueado | HTTP sin permiso | Configurar debug network security |

---

## 17. Matriz de trazabilidad académica

> **Estado:** evalúa el **sistema completo**, no solo este documento. `api.md` especifica; la API tiene autenticación dual y ABM de mascotas implementados, pero la app Android no existe. Por eso la mayoría de los requisitos figuran como parcialmente cumplidos o pendientes. No se marca "cumplido" solo por estar documentado.

### 17.1. Plataformas de Desarrollo (`Final.pdf`)

| Parcial | Requisito de la consigna | Sección de api.md | Funcionalidad / componente | Estado | Evidencia |
|---|---|---|---|---|---|
| PD | Crear una API consumible por la app del TP | §7, §10 | API Express con endpoints para todos los recursos | 🟡 Implementada salvo pagos | `src/`; auth, mascotas, tratamientos, turnos y disponibilidad; falta payments |
| PD | Mínimo dos tipos de usuarios | §4.2, §9.6 | 4 roles y matriz de permisos | ✅ Implementado | Roles y ownership en auth, mascotas, tratamientos y turnos |
| PD | Seguridad de endpoints restringidos con access token | §9 | JWT web + Firebase ID Token + roles | ✅ Implementado | Middlewares de auth, CSRF y autorización |
| PD | Datos del frontend gestionados por la API | §8, §10, §16.6 | Contratos y migración de la web | ❌ Pendiente | Web en mocks (`VITE_API_READY=false`) |
| PD | Separación frontend/backend | §7, §16 | Tres repos: web, API, Android | 🟡 Parcialmente cumplido | Backend implementado; `frontend/` vacío |
| PD | Frontend de cursada funcionando y mejorado | §16.6 | Web React existente | 🟡 Parcialmente cumplido | Web funciona en mocks; no contra API |
| PD | Documento con nombre del proyecto y grupo | §19 | Documento de entrega | ❌ Pendiente | No existe en el repo |
| PD | Carpetas `frontend/` y `backend/` o URLs | §7.4, §19 | Repos GitHub | 🟡 Parcialmente cumplido | URLs existen; contenido incompleto |
| PD | Demo con todos los integrantes | §16 | Guion de demo y usuarios | ❌ Pendiente | Sin API/Android funcionando |
| PD | El código solo no alcanza: hay que demostrar | §16 | Demo local | ❌ Pendiente | Requiere implementación |

### 17.2. Aplicaciones Móviles (`26.2-am-final.pdf`)

| Parcial | Requisito de la consigna | Sección de api.md | Funcionalidad / componente | Estado | Evidencia |
|---|---|---|---|---|---|
| AM | Repo GitHub con nombre `final-am-ac...` | §16.7 | Repo Android | ❌ Pendiente | No existe repo móvil |
| AM | Repo público y colaborador `sergiomedinaio` | — | Configuración GitHub | ❌ Pendiente | No verificable; no hay repo |
| AM | Entrega por DvPanel 24 h antes | — | Documento de entrega | ❌ Pendiente | No existe |
| AM | Varias pantallas con navegación | §10 | API para pantallas | ❌ Pendiente (app) | API especificada; app no existe |
| AM | Informe por pantalla y flujo | — | Documento móvil | ❌ Pendiente | No existe |
| AM | ConstraintLayout | — | Layouts Android | ❌ Pendiente | No hay app |
| AM | LinearLayout vertical/horizontal | — | Layouts Android | ❌ Pendiente | No hay app |
| AM | Button y TextView | — | UI Android | ❌ Pendiente | No hay app |
| AM | Contenido real + imágenes | §10.4.7–10.4.9, §12.2 | `pets.photo_*` + endpoints binarios | ❌ Pendiente (app) | API/DB especificadas; app no existe |
| AM | Eventos | — | UI Android | ❌ Pendiente | No hay app |
| AM | Comportamiento dinámico | §10 | CRUD de mascotas/turnos | ❌ Pendiente (app) | API lista para CRUD |
| AM | Datos en variables de la Activity | — | UI Android | ❌ Pendiente | No hay app |
| AM | Pasaje de datos entre Activities | §10 | IDs de mascota/turno | ❌ Pendiente (app) | API devuelve IDs |
| AM | Firebase Auth (al menos login) | §9 | Login Firebase | ❌ Pendiente (app) | API verifica tokens; app no existe |
| AM | Firestore con al menos un documento | §9.13, §13.2 | Preferencias/notificaciones | ❌ Pendiente | Sin reglas/configuración |
| AM | Registro de usuario (para 10) | §10.1.1 | `register-profile` | ❌ Pendiente (app) | API especificada |
| AM | Firestore collection (para 10) | §9.13 | Colección de preferencias/notificaciones | ❌ Pendiente | Sin configuración |
| AM | Diseño y usabilidad (para 10) | — | UI Android | ❌ Pendiente | No hay app |
| AM | Uso apropiado de clases (para 10) | — | Arquitectura Android | ❌ Pendiente | No hay app |
| AM | Descarga de imágenes desde URL (para 10) | §10.4.8, §8.10 | Glide + `GET /pets/:id/photo` | ❌ Pendiente | Endpoint y `ETag` especificados; app no existe |
| AM | Contenido desde URL con librería (para 10) | §13 | Retrofit/Glide | ❌ Pendiente | No hay app |
| AM | Toasts (para 10) | — | UI Android | ❌ Pendiente | No hay app |
| AM | Recursos strings/dimens/colors (para 10) | — | Recursos Android | ❌ Pendiente | No hay app |
| AM | Interacciones con base de datos (para 10) | §10 | CRUD vía API/Firestore | ❌ Pendiente | API especificada |
| AM | Conventional commits (para 10) | — | Historial Android | ❌ Pendiente | No hay repo |
| AM | Extras para envío de paquetes (para 10) | — | Intents Android | ❌ Pendiente | No hay app |
| AM | Arquitectura/Maps/DB local (opcional) | — | Extras | ❌ Pendiente | No hay app |
| AM | Cada integrante en la mesa y con cambios | — | GitHub/defensa | ❌ Pendiente | Repos nuevos solo con commits de Marcos |
| AM | Equipos de 2 integrantes | — | Modalidad | ⚠️ Decisión externa | PDF pide 2; el equipo tiene 3 con autorización no evidenciada |

### 17.3. Riesgos de pérdida de puntos

| Riesgo | Impacto | Acción |
|---|---|---|
| La API todavía no tiene pagos | Medio: falta un módulo de negocio | Implementar pagos y reportes |
| No hay app Android | Alto: AM no cumple el mínimo | Crear repo y app |
| Repos nuevos solo con commits de Marcos | Alto: AM exige cambios de cada integrante | Distribuir tareas y commits |
| Nombre del repo móvil y 3 integrantes | Medio: hasta -2 puntos por nombre | Confirmar con el docente |
| Firebase sin configurar | Alto: no hay login real | Crear proyecto y credenciales |
| Web en mocks | Alto: PD exige datos vía API | Migrar la web |
| `frontend/` vacío | Medio: entrega incompleta | Copiar el código del Parcial 2 |
| Documento de entrega ausente | Alto: DvPanel/entrega | Redactar documento e informe |
| App Android no consume la foto | Medio: AM pierde “imágenes desde URL” | Implementar Glide contra `GET /pets/:id/photo` |
| Falta de tests | Medio: calidad y defensa | Implementar pruebas críticas |

### 17.4. Criterios para aspirar a la máxima calificación

**Plataformas de Desarrollo:**

- La API debe estar funcionando y ser demostrable, no solo documentada.
- Debe haber al menos dos tipos de usuario con permisos distintos y verificables.
- Los endpoints restringidos deben rechazar requests sin token, con token inválido y con rol insuficiente.
- Todos los datos que muestra la web deben provenir de la API; no puede quedar un modo mock para la demo.
- La separación frontend/backend debe ser real y visible en repos o carpetas.
- La demo debe incluir a los tres integrantes y un recorrido funcional completo.

**Aplicaciones Móviles:**

- Repo con el nombre exacto, público y con `sergiomedinaio` como colaborador.
- Varias pantallas navegables, con layouts ConstraintLayout y LinearLayout, Button y TextView.
- Contenido real con imágenes, eventos, comportamiento dinámico y datos que persisten en la Activity.
- Pasaje de datos entre Activities con extras.
- Firebase Auth (login; registro para 10) y Firestore con al menos un documento (colección para 10).
- Recursos de strings/dimens/colors, Toasts, Glide para imágenes desde URL, Retrofit para la API.
- Conventional commits y cambios significativos de cada integrante.
- Informe por pantalla y defensa individual.

`api.md` habilita los flujos de datos, pero **no reemplaza** la app Android ni la demo del frontend. La máxima calificación exige que ambos clientes existan y funcionen.

---

## 18. Auditoría final de calidad

### 18.1. Checklist de arquitectura

- [x] La API sigue principios REST y recursos en plural.
- [x] Hay separación routes/controllers/services/repositories/domain.
- [x] Las reglas de negocio no viven en controllers ni routes.
- [x] Hay manejo central de errores.
- [x] Hay validación en capas.
- [x] Hay transacciones para turnos y tratamientos, incluido el borrado de pagos asociados.
- [x] Hay idempotencia documentada para registro de perfil.
- [x] Hay versionado justificado (sin versión en esta etapa).
- [ ] Implementación del módulo de pagos (pendiente).

### 18.2. Checklist de dominio

- [x] Actores y roles identificados.
- [x] Entidades y atributos documentados.
- [x] Relaciones y cardinalidades documentadas.
- [x] Ciclos de vida y transiciones documentados.
- [x] Reglas de negocio con ID y errores.
- [x] Casos de uso principales y secundarios.
- [x] Flujos alternativos y excepciones.
- [x] Historial derivado, sin tabla duplicada.
- [x] Límite Firestore/MySQL documentado.

### 18.3. Checklist de endpoints

- [x] Todos los casos de uso tienen endpoints.
- [x] Métodos HTTP apropiados.
- [x] Request/response documentados.
- [x] Códigos HTTP definidos.
- [x] Rutas consistentes.
- [x] Paginación, filtros y ordenamiento.
- [x] Errores específicos por endpoint.
- [x] Efectos y persistencia por endpoint.
- [x] Endpoints de foto `PUT/GET/DELETE /pets/:id/photo`.
- [x] No hay endpoints de acción redundantes.

### 18.4. Checklist de seguridad

- [x] Autenticación Firebase documentada.
- [x] Verificación con Admin SDK.
- [x] Roles desde MySQL.
- [x] Ownership en servicios.
- [x] Matriz de permisos.
- [x] Prevención de inyección SQL.
- [x] CORS, Helmet y CSRF.
- [x] Secretos fuera de Git.
- [x] Errores y logs seguros.
- [x] Validación de imágenes (JPEG, 1 MB, magic bytes, dimensiones).
- [x] Firestore con reglas propuestas y sin fotos de mascotas.
- [ ] Configuración real de Firebase (pendiente).

### 18.5. Checklist de persistencia

- [x] Esquema MySQL documentado.
- [x] FKs, CHECKs, índices y cardinalidades.
- [x] `duration_minutes` y regla de fin ≤ 17:30.
- [x] Solapamiento transaccional.
- [x] Pagos parciales y saldo.
- [x] Columnas `photo_*` en `pets` y CHECK de consistencia.
- [x] Migración de `duration_minutes`.
- [x] Migración de foto en `pets`.
- [x] Seed demo propuesto.
- [ ] Script ejecutado y verificado en MySQL (pendiente).

### 18.6. Checklist académico

- [x] Requisitos de PD mapeados.
- [x] Requisitos de AM mapeados.
- [x] Riesgos de puntaje identificados.
- [x] Decisiones justificadas.
- [x] Vacíos explicitados.
- [x] Separación documentado/implementado/pendiente.
- [ ] API implementada y demostrable (pendiente).
- [ ] App Android implementada (pendiente).
- [ ] Frontend migrado (pendiente).
- [ ] Documento de entrega (pendiente).

### 18.7. Definición de “API terminada”

1. `npm run dev` levanta en `localhost:3000`.
2. `GET /api/health` devuelve `200`.
3. Los endpoints de autenticación, mascotas, tratamientos, turnos y disponibilidad están implementados con envelope JSON y foto binaria. Pagos queda pendiente.
4. Firebase Auth funciona con los 4 usuarios demo.
5. La matriz de permisos se cumple en tests.
6. La concurrencia de turnos está probada.
7. Los pagos parciales y el saldo están probados.
8. La foto se sube, descarga con `ETag` y se borra.
9. Los listados no incluyen `photo_data`.
10. `npm test` pasa en verde.
11. La web y Android consumen la API sin mocks.
12. `api.md` se mantiene sincronizado con el código.

---

## 19. Anexos

### 19.1. Ejemplos cURL

> Reemplazar `<TOKEN>` por un Firebase ID Token real. No pegar tokens en repositorios.

**Registro de perfil**

```bash
curl -X POST http://localhost:3000/api/auth/register-profile \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Juan","lastName":"Pérez","phone":"3511234567"}'
```

**Perfil propio**

```bash
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <TOKEN>"
```

**Subir foto de mascota**

```bash
curl -X PUT http://localhost:3000/api/pets/3/photo \
  -H "Authorization: Bearer <TOKEN>" \
  -F "photo=@luna.jpg;type=image/jpeg"
```

**Descargar foto**

```bash
curl http://localhost:3000/api/pets/3/photo \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Accept: image/jpeg" \
  -o luna.jpg
```

**Disponibilidad**

```bash
curl "http://localhost:3000/api/veterinarians/2/availability?date=2026-12-02&durationMinutes=30" \
  -H "Authorization: Bearer <TOKEN>"
```

**Crear turno (cliente)**

```bash
curl -X POST http://localhost:3000/api/appointments \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "petId": 3,
    "veterinarianId": 2,
    "appointmentDate": "2026-12-02",
    "appointmentTime": "09:30",
    "durationMinutes": 30,
    "reason": "Control general"
  }'
```

**Registrar pago (recepción)**

```bash
curl -X POST http://localhost:3000/api/payments \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"appointmentId":101,"amount":5000,"method":"cash"}'
```

**Reporte**

```bash
curl "http://localhost:3000/api/reports/summary?from=2026-11-01&to=2026-11-29" \
  -H "Authorization: Bearer <TOKEN>"
```

### 19.2. Datos de demostración

Los mocks actuales contienen:

| Entidad | Cantidad |
|---|---|
| Usuarios | 4 |
| Mascotas | 10 |
| Turnos | 44 |
| Tratamientos | 6 |
| Pagos | 25 |

El seed propuesto (`scripts/seed-demo.js`) debe:

1. Crear los 4 usuarios en Firebase si no existen.
2. Insertar sus perfiles MySQL con `firebase_uid`.
3. Insertar mascotas, turnos, tratamientos y pagos de forma idempotente.
4. Respetar las reglas de duración y no solapamiento.
5. Subir al menos una foto JPEG para probar `PUT/GET /pets/:id/photo`.
6. No ejecutarse en producción.

### 19.3. Registro de decisiones

| ID | Decisión | Estado | Justificación |
|---|---|---|---|
| `D-01` | Web JWT propio; mobile Firebase ID Token | Adoptada | Doble autenticación acordada |
| `D-02` | Roles en MySQL, sin custom claims | Confirmada | Fuente de verdad única |
| `D-03` | Base `/api` sin versión | Confirmada | Decisión Android y alcance |
| `D-04` | Envelope uniforme | Adoptada | Consistencia web/Android |
| `D-05` | Express 5 + mysql2 + Zod | Adoptada | Stack mínimo y actual |
| `D-06` | Sin ORM | Adoptada | Transparencia SQL/académica |
| `D-07` | Disponibilidad por endpoint | Confirmada | Privacidad del cliente |
| `D-08` | Bloqueo del veterinario en transacción | Adoptada | Evita doble reserva |
| `D-09` | Fechas pasadas solo staff | Adoptada | Registros históricos |
| `D-10` | Pagos parciales con tope | Confirmada | Modelo documentado |
| `D-11` | Foto binaria JPEG en `pets` (`photo_*`) + endpoint | Adoptada | Simple, compartida y sin Firestore |
| `D-12` | Seed demo con Firebase Admin | Propuesta | Demo real |
| `D-13` | Firestore solo preferencias/notificaciones | Confirmada | No duplicar dominio |
| `D-14` | Sin Docker; MySQL local | Confirmada | Restricción del equipo |

### 19.4. Referencias

- `README.md` — alcance funcional y arquitectura general.
- `database.md` - modelo relacional, `duration_minutes`, columnas de foto y `auth_tokens`.
- `firebase_auth.md` - flujo de autenticación mobile.
- `AUTH.md` - implementación de autenticación web JWT y mobile Firebase.
- `script.sql` — esquema físico canónico.
- `consignas/Final.pdf` — consigna de Plataformas de Desarrollo.
- `consignas/26.2-am-final.pdf` — consigna de Aplicaciones Móviles.
- `PARCIAL2_DIFILIPPO_PINERUA_VILCA` — web React y contratos esperados.
- `parcial-1-am-acn4av-difilippo-pinerua-vilca` — referencia Android de Firebase/Toasts/Intents.

### 19.5. Documentos que deben mantenerse sincronizados

- `README.md`: alcance funcional y reglas generales.
- `database.md`: tablas, columnas y restricciones.
- `firebase_auth.md`: identidad mobile y límites de Firestore.
- `AUTH.md`: contrato implementado de autenticación web/mobile.
- `script.sql`: esquema físico canónico.
- `frontend/README.md`: contrato de consumo desde la web.

Si cambia el esquema, actualizar `database.md` y `script.sql`. Si cambia el contrato, actualizar `api.md` y los clientes.

### 19.6. Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 29/11/2026 | Especificación inicial completa |
| 1.1 | 29/11/2026 | Foto de mascota en `pets` con BLOB, SHA-256 y endpoints `PUT/GET/DELETE` |
| 1.2 | 30/11/2026 | Implementación inicial de auth web JWT y mobile Firebase |

---

**Fin de `api.md`.**

