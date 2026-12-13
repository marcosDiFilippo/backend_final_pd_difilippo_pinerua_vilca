# PataSana — Especificación técnica de la API REST

**Proyecto:** PataSana — Sistema de gestión veterinaria  
**Componente:** Backend / API REST  
**Stack:** Node.js + Express + MySQL + JWT + bcrypt  
**Repositorio backend:** [marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca](https://github.com/marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca)  
**Repositorio frontend:** [marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca](https://github.com/marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca)  
**Versión del documento:** 2.0  
**Fecha:** 13/12/2026  
**Estado:** Implementación completa. API, autenticación web, usuarios, mascotas, tratamientos, turnos, disponibilidad, pagos, reportes y frontend integrado.  
**Integrantes:** Marcos Di Filippo · Daniela Piñerua · Gianluca Vilca

> **Regla de lectura:** este documento describe el contrato implementado y el estado real del repositorio. Las funcionalidades no implementadas se indican explícitamente como pendientes.

> **Autenticación:** la aplicación es exclusivamente web. Usa **JWT propio con cookie HttpOnly + CSRF** y contraseñas bcrypt. La especificación implementada está en `AUTH.md`.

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
- La **API REST** es la única capa con acceso directo a MySQL. La web React consume la API mediante Axios.
- La **web** usa un JWT propio de Express con cookie HttpOnly y CSRF.
- Las contraseñas web se guardan hasheadas con bcrypt. Los tokens web se guardan hasheados en `auth_tokens`.
- El **dominio relacional** se compone de cinco tablas de negocio: `users`, `pets`, `treatments`, `appointments` y `payments`. Se agrega `auth_tokens` para las sesiones web. El historial clínico no tiene tabla propia: se deriva de turnos completados y tratamientos.
- La agenda usa **bloques de 30 minutos**, de 09:00 a 17:30, con `duration_minutes` (30–510, múltiplo de 30) y validación transaccional de solapamientos por veterinario. El turno completo debe terminar antes o a las 17:30. Los turnos cancelados no bloquean.
- La **disponibilidad** se expone mediante un endpoint específico para que un cliente no necesite ver los turnos de otros clientes.
- La API se organiza en capas: `routes → controllers → services → repositories`, con `domain/` para reglas puras, `validators/` para validación sintáctica y `middlewares/` para autenticación, autorización, CSRF y errores.
- **Estado real del repositorio:** API y frontend implementados e integrados. La suite del backend tiene 153 tests pasando.
- **Objetivo académico:** que la especificación permita implementar una API demostrable y defendible, cumpliendo los requisitos de la consigna de Plataformas de Desarrollo.
- **Límite importante:** `api.md` no reemplaza al frontend web. La matriz de trazabilidad distingue lo implementado de los entregables documentales y de demo.

---

## 2. Fuentes, método y estado verificado

### 2.1. Documentos analizados

| Fuente | Ubicación | Uso en este documento |
|---|---|---|
| README general | `backend/README.md` | Alcance funcional, roles, arquitectura, reglas generales |
| Documentación de base de datos | `backend/database.md` | Tablas, atributos, relaciones, restricciones, `duration_minutes` |
| Autenticación web | `backend/AUTH.md` | JWT, cookies, CSRF, contraseñas y sesiones |
| Script SQL canónico | `backend/script.sql` | Esquema físico, CHECKs, índices, consulta de solapamiento y seed |
| Consigna Plataformas de Desarrollo | `consignas/Final.pdf` | API consumible, dos tipos de usuario, access token, separación, entrega |
| Frontend final | `frontend/README.md` y repositorio web | Contratos consumidos por la web, rutas, roles y flujos |

### 2.2. Estado verificado del repositorio

| Elemento | Estado | Evidencia |
|---|---|---|
| `backend/` como repo Git | ✅ | Remote `marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca`, rama `main` |
| Commits del backend | ✅ | Auth web, usuarios, mascotas, tratamientos, turnos, pagos y reportes |
| Código de API | ✅ Implementado | `src/routes`, `src/controllers`, `src/services`, `src/repositories`, `src/validators` |
| `package.json` del backend | ✅ Existe | Dependencias instaladas y `package-lock.json` |
| `.gitignore` del backend | ✅ Existe | Protege `.env` y `node_modules` |
| `frontend/` como repo Git | ✅ | Remote `marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca` |
| Código del frontend | ✅ Integrado | Auth, mascotas, turnos, tratamientos, historial, pagos y usuarios consumen la API |
| Esquema SQL canónico | ✅ | `backend/script.sql`, con `duration_minutes` en `appointments` |
| Usuarios demo en MySQL | ✅ Admin inicial y seed | `admin@patasana.com` y usuarios demo al final de `script.sql` |
| Web contra API real | ✅ | Axios con cookies, CSRF y endpoints reales; sin mocks ni `localStorage` |
| Tests del backend | ✅ 153 pasando | `npm test` con `node:test` |

### 2.3. Cómo se distingue cada tipo de afirmación

- **Verificado:** surge de archivos del repositorio o de las consignas.
- **Requisito:** obligación explícita de una consigna o de la documentación del proyecto.
- **Decisión adoptada:** resolución necesaria para eliminar ambigüedad; se justifica.
- **Propuesta:** mejora recomendada que no estaba cerrada en las fuentes; requiere aprobación o implementación.
- **Pendiente:** no existe código o configuración que lo respalde.

### 2.4. Estado actual del sistema

1. La web usa JWT propio con cookie HttpOnly y CSRF.
2. La web y la documentación usan la base `/api`.
3. `duration_minutes` existe en MySQL, la API lo expone como `durationMinutes` y la agenda lo usa para renderizar y redimensionar turnos.
4. La agenda abre a las 09:00 y cierra a las 17:30; el turno completo debe terminar antes o a esa hora.
5. El cliente consulta disponibilidad con `GET /veterinarians/:id/availability` y no descarga turnos de otros clientes.
6. Los pagos parciales y el CRUD de pagos están implementados.
7. La autorización por rol y propiedad está implementada en auth, usuarios, mascotas, tratamientos, turnos y pagos.
8. El admin crea usuarios web con contraseña; MySQL guarda el hash bcrypt.
9. `backend/script.sql` es el único esquema canónico.
10. El admin inicial y el seed demo se cargan desde `script.sql`.
11. El frontend consume la API real en todas sus features.
12. La suite del backend tiene 153 tests pasando.

---

## 3. Alcance de la API

### 3.1. Incluido

- Registro web de clientes con contraseña.
- Consulta y edición del perfil propio.
- Administración de usuarios y roles por parte de `admin`.
- Gestión de mascotas con ownership por cliente.
- Agenda de turnos con duración, disponibilidad y control de solapamientos.
- Gestión de tratamientos y sesiones representadas por turnos.
- Registro de pagos totales y parciales.
- Historial clínico derivado por mascota.
- Reportes y balance para administración.
- Health check.

### 3.2. Fuera de alcance

- Teleconsulta o videollamadas.
- Recetas electrónicas con firma digital.
- Integración con laboratorios, contabilidad o pasarelas de pago.
- Comercio electrónico o venta de productos.
- Geolocalización o seguimiento de mascotas.
- Multi-sucursal.
- Borrado físico de usuarios o mascotas con historia. Excepciones: el `DELETE` de un tratamiento elimina sus sesiones y pagos, y el `DELETE` de un turno elimina sus pagos, en ambos casos dentro de una transacción.
- Notificaciones push implementadas por el backend.

### 3.3. Restricciones del entorno de demo

- Sin Docker.
- MySQL local de WAMP + MySQL Workbench.
- Backend en `http://localhost:3000`.
- Web en `http://localhost:5173`.

---

## 4. Dominio del negocio

### 4.1. Problema y objetivo

La clínica gestiona clientes, mascotas, turnos, tratamientos, historial clínico y pagos en distintos soportes. PataSana centraliza esa información en MySQL y expone una API común para que la web opere sobre la misma fuente de verdad, con reglas de negocio y permisos aplicados en el servidor.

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
**Responsabilidad:** representar la identidad web y los permisos en MySQL.

| Atributo | Tipo de dominio | Obligatorio | Restricción |
|---|---|---|---|
| `id` | entero | Sí | PK, autoincremental |
| `passwordHash` | string | Sí | bcrypt; interno |
| `firstName` | string | Sí | 1–100 caracteres |
| `lastName` | string | Sí | 1–100 caracteres |
| `email` | string | Sí | Único, formato válido, ≤ 255 |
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
| `createdAt` | timestamp | Sí | UTC |
| `updatedAt` | timestamp | Sí | UTC |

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
| Access token | JWT firmado por la API que identifica al usuario web |
| Envelope | Estructura uniforme de respuesta (`success`, `data`, `error`) |
| DTO | Objeto de transferencia de datos entre API y cliente |
| Slot | Bloque de 30 minutos usado por la agenda |

---

## 5. Reglas de negocio

> Cada regla tiene un identificador estable para poder citarla en tests, endpoints y matriz de trazabilidad. Las reglas marcadas con **(P)** son propuestas justificadas que no estaban explícitas en la documentación original.

### 5.1. Identidad, usuarios y roles

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-U01` | `email` es único. | User | No puede existir dos usuarios con el mismo email. | `409 EMAIL_IN_USE` |
| `RN-U02` | La contraseña se guarda con bcrypt. | User | No se guardan contraseñas en texto plano. | — |
| `RN-U03` | El registro público crea siempre `client`. | User | Cualquier rol enviado en el body se ignora o se rechaza. | `422 FORBIDDEN_FIELD` |
| `RN-U04` | Solo `admin` crea usuarios o asigna roles privilegiados. | User | `POST /users` y `PATCH /users/:id` con `role` exigen admin. | `403 FORBIDDEN` |
| `RN-U05` | Un usuario inactivo no accede a recursos protegidos. | User | `active=false` produce rechazo aunque el token sea válido. | `403 ACCOUNT_DISABLED` |
| `RN-U06` | No se elimina físicamente un usuario con historia. | User | Se usa `active=false`. | `409 USER_HAS_HISTORY` |
| `RN-U07` | La UI bloquea desactivar al último admin activo; el backend no valida esa regla actualmente. | User | Deuda técnica conocida. | — |
| `RN-U08` | (P) Un admin no puede cambiarse su propio rol. | User | Evita perder acceso accidentalmente. | `409 SELF_ROLE_CHANGE` |
| `RN-U09` | El email no se modifica desde la API. | User | El email queda fijo una vez creado el usuario. | `422 VALIDATION_ERROR` |

### 5.2. Mascotas

| ID | Regla | Entidades | Condición / resultado | Error |
|---|---|---|---|---|
| `RN-P01` | Toda mascota tiene un único dueño `client` activo. | Pet, User | Se valida rol y estado del dueño. | `422 INVALID_PET_OWNER` |
| `RN-P02` | Un cliente solo accede a sus propias mascotas y datos asociados. | Pet, Appointment, Treatment, Payment | Ownership por `pet.ownerId`. | `404 NOT_FOUND` / `403 FORBIDDEN` |
| `RN-P03` | El personal accede a mascotas según su rol. | Pet | Vet/receptionist/admin pueden leer; la escritura se limita. | `403 FORBIDDEN` |
| `RN-P04` | Una mascota con turnos o tratamientos no se borra físicamente. | Pet | `DELETE` es baja lógica. | — |
| `RN-P05` | `birthDate`, si existe, no puede ser futura. | Pet | Validación de dominio y backend. | `422 VALIDATION_ERROR` |
| `RN-P06` | `weight`, si existe, debe ser > 0. | Pet | CHECK de MySQL y validación de API. | `422 VALIDATION_ERROR` |
| `RN-P07` | `species` y `sex` pertenecen a enums definidos. | Pet | `dog/cat/bird/rodent/other`; `male/female/unknown`. | `422 VALIDATION_ERROR` |
| `RN-P08` | (P) No se puede dar de baja una mascota con turnos futuros activos. | Pet, Appointment | Se debe cancelar/reprogramar primero. | `409 PET_HAS_FUTURE_APPOINTMENTS` |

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
| `RN-T02` | `totalSessions` debe ser > 0. | Treatment | CHECK y validación. | `422 VALIDATION_ERROR` |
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
| `RN-PY02` | `amount > 0`, con dos decimales. | Payment | CHECK y validación. | `422 VALIDATION_ERROR` |
| `RN-PY03` | Métodos: `cash`, `transfer`, `card`. | Payment | Enum. | `422 VALIDATION_ERROR` |
| `RN-PY04` | Solo `receptionist` y `admin` registran pagos. | Payment | Autorización por rol. | `403 FORBIDDEN` |
| `RN-PY05` | `registeredById` sale del token, no del body. | Payment, User | Trazabilidad. | — |
| `RN-PY06` | La suma de pagos no supera `appointments.amount`. | Payment, Appointment | Validación transaccional. | `409 PAYMENT_EXCEEDS_BALANCE` |
| `RN-PY07` | (P) No se registran pagos sobre turnos cancelados. | Payment, Appointment | Coherencia financiera. | `409 APPOINTMENT_CANCELLED` |
| `RN-PY08` | Un turno puede tener varios pagos parciales. | Payment | 1:N. | — |
| `RN-PY09` | El saldo es `amount - SUM(payments.amount)`. | Appointment, Payment | Cálculo en SQL. | — |
| `RN-PY10` | Recepción y admin pueden editar y eliminar pagos; el cliente solo consulta. | Payment | `PATCH/DELETE /payments/:id`. | `403 FORBIDDEN` |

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
| `RN-S01` | Todo endpoint protegido exige JWT web en cookie. | — | Cookie `access_token`. | `401 UNAUTHORIZED` |
| `RN-S02` | La API verifica firma, emisor, audiencia y expiración. | — | Express JWT. | `401 INVALID_TOKEN` |
| `RN-S03` | El usuario se busca por `id` y debe estar activo. | User | Si no existe, no se autoriza. | `401 INVALID_TOKEN` |
| `RN-S04` | El rol y el estado salen de MySQL. | User | No se confía en claims ni en el body. | `403` |
| `RN-S05` | El ownership se valida en el servicio. | — | No alcanza con ocultar botones. | `404/403` |
| `RN-S06` | Los secretos viven en variables de entorno fuera de Git. | — | `.env`. | — |
| `RN-S07` | Los errores no exponen stack, SQL, tokens ni contraseñas. | — | Middleware central. | — |
| `RN-S08` | Las consultas SQL usan parámetros, nunca concatenación. | — | `mysql2` prepared statements. | — |
| `RN-S09` | Las fechas de turno son hora local de la clínica; los timestamps son UTC. | — | Evita ambigüedad. | — |
| `RN-S10` | El dinero se opera con DECIMAL; no se suman montos con floats en JS. | — | SQL/Decimal. | — |

---

## 6. Casos de uso

### 6.1. Catálogo

| ID | Caso de uso | Actor principal | Endpoints |
|---|---|---|---|
| `CU-01` | Registro de cliente | Cliente | `POST /auth/register` |
| `CU-02` | Inicio de sesión y perfil | Todos | `POST /auth/login`, `GET /auth/me` |
| `CU-03` | Alta de usuario privilegiado | Admin | `POST /users` |
| `CU-04` | Gestión de mascotas | Cliente / staff | `/pets` |
| `CU-05` | Consulta de disponibilidad y solicitud de turno | Cliente | `/veterinarians/:id/availability`, `POST /appointments` |
| `CU-06` | Creación/confirmación de turno desde recepción | Recepcionista | `/appointments` |
| `CU-07` | Atención y cierre de turno | Veterinario | `PATCH /appointments/:id` |
| `CU-08` | Creación de tratamiento | Veterinario / recepción / admin | `POST /treatments` |
| `CU-09` | Eliminación de tratamiento | Veterinario / recepción / admin | `DELETE /treatments/:id` |
| `CU-10` | Registro y gestión de pagos | Recepcionista / admin | `POST /payments`, `PATCH /payments/:id`, `DELETE /payments/:id` |
| `CU-11` | Consulta de historial y pagos | Cliente | `/appointments`, `/treatments`, `/payments` |
| `CU-12` | Reportes y balance | Admin | `/reports/summary` |
| `CU-13` | Desactivación de usuario/mascota | Admin / dueño | `PATCH /users/:id`, `DELETE /pets/:id` |
| `CU-14` | Consulta de agenda | Vet / recepción / admin | `GET /appointments` |

### 6.2. `CU-01` — Registro de cliente

**Actor:** persona que se registra en la web.  
**Objetivo:** crear una cuenta web con rol `client`.  
**Precondiciones:** email libre.  
**Flujo principal:**
1. El cliente envía `POST /api/auth/register` con nombre, apellido, email, contraseña y teléfono.
2. La API valida los datos.
3. La API hashea la contraseña con bcrypt.
4. La API inserta `users` con rol `client` y `active=true`.
5. Devuelve el perfil creado.
6. El cliente inicia sesión con `POST /api/auth/login`.
**Excepciones:** email duplicado (`409`); datos inválidos (`422`); MySQL caído (`503`).  
**Postcondiciones:** existe un usuario `client` con contraseña web.  
**Endpoints:** `POST /api/auth/register`, `POST /api/auth/login`.

### 6.3. `CU-02` — Inicio de sesión y perfil

**Actor:** cualquier usuario registrado.  
**Objetivo:** autenticarse y obtener rol/estado.  
**Precondiciones:** usuario web con contraseña y `active=true`.  
**Flujo principal:**
1. El cliente envía email y contraseña a `POST /api/auth/login`.
2. La API compara la contraseña con `password_hash`.
3. La API genera un JWT y guarda su hash en `auth_tokens`.
4. La API setea las cookies `access_token` y `csrf_token`.
5. Devuelve el perfil y el rol.
6. El cliente consulta `GET /api/auth/me` para restaurar la sesión al recargar.
**Excepciones:** credenciales inválidas (`401`); usuario inactivo (`403 ACCOUNT_DISABLED`).  
**Postcondiciones:** el cliente conoce el rol y puede navegar.  
**Endpoints:** `POST /api/auth/login`, `GET /api/auth/me`.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant D as MySQL

    C->>A: POST /api/auth/login { email, password }
    A->>D: SELECT * FROM users WHERE email = ?
    D-->>A: password_hash, role, active
    alt credenciales válidas y activo
        A->>D: INSERT auth_tokens (jti, sha256)
        A-->>C: 200 { user } + cookies
    else inválidas
        A-->>C: 401 INVALID_CREDENTIALS
    end
    C->>A: GET /api/auth/me (cookie access_token)
    A->>D: SELECT token y usuario
    A-->>C: 200 { user }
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

**Actor:** veterinario asignado, recepción o admin.
**Objetivo:** marcar el turno como realizado y registrar observaciones.
**Precondiciones:** turno `pending/confirmed`; el veterinario solo puede operar sus propios turnos.
**Flujo principal:**
1. El actor consulta la agenda (`GET /appointments?from=&to=`).
2. Abre el detalle (`GET /appointments/:id`).
3. Envía `PATCH /appointments/:id` con `status: "completed"` y `notes`.
4. La API valida alcance, estado y notas.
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

### 6.7. `CU-10` — Registro y gestión de pagos

**Actor:** recepción o admin.  
**Objetivo:** registrar, corregir o eliminar un pago total o parcial de un turno.  
**Precondiciones:** turno existente, no cancelado, con saldo.  
**Flujo principal:**
1. La recepción consulta el turno y su saldo (`GET /appointments/:id`).
2. Envía `POST /payments` con turno, importe y método.
3. La API valida rol, turno, importe y método.
4. En una transacción, bloquea el turno, suma pagos existentes y verifica que no supere el importe.
5. Inserta el pago con `registeredById` del token.
6. Devuelve `201` con el pago.
**Edición y eliminación:** `PATCH /payments/:id` permite corregir importe, método o fecha; `DELETE /payments/:id` elimina el pago. Ambos exigen recepción/admin y recalculan el saldo.
**Alternativos:** si el importe supera el saldo, `409 PAYMENT_EXCEEDS_BALANCE`.  
**Excepciones:** turno cancelado (`409`); turno ajeno (`403`); importe inválido (`422`).  
**Postcondiciones:** saldo actualizado; el cliente puede consultar el pago.  
**Endpoints:** `GET /appointments/:id`, `POST /payments`, `PATCH /payments/:id`, `DELETE /payments/:id`.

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
| `CU-03` | Admin | Crear usuario privilegiado | Admin autenticado; email libre | Valida datos, hashea contraseña e inserta en MySQL | Email duplicado, datos inválidos | Usuario operativo | `POST /users` |
| `CU-04` | Cliente / admin | Gestionar mascotas | Usuario activo; ownership | Lista, crea, edita o da de baja lógica | Mascota ajena, turnos futuros | Mascota actualizada/inactiva | `/pets` |
| `CU-06` | Recepción | Crear/confirmar turno | Turno no solapado | Elige cliente/mascota/vet/fecha; crea `confirmed` | Solapamiento, fecha inválida | Turno visible en agenda | `POST /appointments` |
| `CU-09` | Vet / recepción / admin | Eliminar tratamiento | Tratamiento existente y en alcance | `DELETE /treatments/:id`; borra pagos, sesiones y tratamiento en transacción | Error de DB | Tratamiento y datos asociados eliminados | `DELETE /treatments/:id` |
| `CU-11` | Cliente | Consultar historial y pagos | Ownership | Consulta turnos, tratamientos y pagos de sus mascotas | Mascota ajena | Vista de solo lectura | `/appointments`, `/treatments`, `/payments` |
| `CU-12` | Admin | Consultar métricas y balance | Admin autenticado | Consulta resumen por rango | Rango inválido | Dashboard actualizado | `/reports/summary` |
| `CU-13` | Admin / dueño | Desactivar usuario/mascota | Recurso existente | `PATCH active=false` o `DELETE` lógico | Turnos futuros | Recurso inactivo, historia conservada | `PATCH /users/:id`, `DELETE /pets/:id` |
| `CU-14` | Vet / recepción / admin | Consultar agenda | Usuario activo | Filtra por fecha, estado y veterinario | Sin resultados | Lista de turnos | `GET /appointments` | 

---

## 7. Arquitectura REST y arquitectura interna

### 7.1. Principios REST aplicados

| Principio | Aplicación en PataSana |
|---|---|
| Cliente-servidor | React es el cliente; la API concentra reglas y acceso a MySQL |
| Stateless | Cada request se autentica con la cookie JWT; el servidor no guarda sesión en memoria |
| Interfaz uniforme | Recursos en plural, métodos HTTP estándar, JSON, códigos HTTP coherentes |
| Recursos y colecciones | `/pets`, `/appointments`, `/treatments`, `/payments`, `/users` |
| Identificadores | IDs numéricos en la URL (`/pets/:id`) |
| Representación | JSON con `camelCase`; fechas ISO; montos con dos decimales |
| Cache | Los JSON no se cachean |
| Jerarquía | Subrecursos justificados: `/veterinarians/:id/availability` |
| Acciones | Se evitan endpoints de acción: cancelar es `PATCH status` |
| Versionado | Se usa `/api` sin versión por alcance académico. Si se requiere, se adopta `/api/v1` con política de deprecación. |

**Justificación de `/api` sin versión:** la documentación y el frontend usan `/api`. Introducir `/api/v1` obligaría a cambiar el cliente sin un beneficio académico concreto. El versionado se documenta como evolución futura, no como requisito de esta entrega.

### 7.2. Capas y responsabilidades

| Capa | Responsabilidad | Qué NO debe hacer |
|---|---|---|
| `routes/` | Declarar path, método, middlewares y controller | Lógica de negocio o SQL |
| `controllers/` | Traducir HTTP ↔ servicio: leer `req`, llamar al servicio, elegir status y respuesta | Reglas de dominio, transacciones o consultas SQL |
| `services/` | Casos de uso, autorización de ownership, transacciones, coordinación de repositorios y reglas | Formatear HTTP o construir SQL crudo |
| `repositories/` | SQL parametrizado, mapeo fila → DTO, paginación y filtros | Reglas de negocio o respuestas HTTP |
| `domain/` | Reglas puras: solapamiento, horarios, transiciones, saldo, errores de dominio | Depender de Express o MySQL |
| `validators/` | Esquemas de entrada (tipos, formatos, longitudes, enums) | Consultar la base o decidir permisos |
| `middlewares/` | Autenticación, autorización por rol, CSRF, validación, request ID y errores | Lógica de un recurso específico |
| `config/` | Variables de entorno, pool MySQL, constantes | Lógica de negocio |
| `utils/` | Fechas, dinero, paginación, mapeos auxiliares | Acceso a datos |

**Principio de dependencia:** `routes → controllers → services → repositories`. `services` puede usar `domain`, `validators` no conoce `services`, `domain` no conoce a nadie. Los repositorios no se llaman entre sí.

### 7.3. Ciclo de vida de una request

```mermaid
flowchart LR
    A[Request HTTP] --> B[requestId]
    B --> C[CORS / Helmet / body limit]
    C --> E[authenticateWeb]
    E --> F[requireRole]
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

### 7.4. Estructura de carpetas

```text
backend/
??? api.md
??? README.md
??? AUTH.md
??? database.md
??? script.sql
??? .env.example
??? package.json
??? scripts/
?   ??? db-setup.js
??? src/
?   ??? app.js
?   ??? server.js
?   ??? config/
?   ?   ??? db.js
?   ?   ??? env.js
?   ??? routes/
?   ?   ??? index.js
?   ?   ??? auth.routes.js
?   ?   ??? users.routes.js
?   ?   ??? veterinarians.routes.js
?   ?   ??? pets.routes.js
?   ?   ??? appointments.routes.js
?   ?   ??? treatments.routes.js
?   ?   ??? payments.routes.js
?   ?   ??? reports.routes.js
?   ?   ??? health.routes.js
?   ??? controllers/
?   ?   ??? auth.controller.js
?   ?   ??? users.controller.js
?   ?   ??? veterinarians.controller.js
?   ?   ??? pets.controller.js
?   ?   ??? appointments.controller.js
?   ?   ??? treatments.controller.js
?   ?   ??? payments.controller.js
?   ?   ??? reports.controller.js
?   ??? services/
?   ?   ??? auth.service.js
?   ?   ??? users.service.js
?   ?   ??? veterinarians.service.js
?   ?   ??? pets.service.js
?   ?   ??? appointments.service.js
?   ?   ??? availability.service.js
?   ?   ??? treatments.service.js
?   ?   ??? payments.service.js
?   ?   ??? reports.service.js
?   ??? repositories/
?   ?   ??? users.repository.js
?   ?   ??? auth-tokens.repository.js
?   ?   ??? pets.repository.js
?   ?   ??? appointments.repository.js
?   ?   ??? treatments.repository.js
?   ?   ??? payments.repository.js
?   ?   ??? reports.repository.js
?   ??? domain/rules/
?   ?   ??? appointment.rules.js
?   ?   ??? availability.rules.js
?   ?   ??? treatment.rules.js
?   ??? validators/
?   ??? middlewares/
?   ?   ??? auth.js
?   ?   ??? csrf.js
?   ?   ??? validate.js
?   ?   ??? error-handler.js
?   ?   ??? not-found.js
?   ?   ??? request-id.js
?   ??? utils/
?       ??? clinic-time.js
?       ??? errors.js
?       ??? tokens.js
??? tests/
    ??? integration/
    ??? unit/
```

**No se usa ORM** (Sequelize, Prisma, TypeORM): el proyecto es académico y necesita demostrar SQL, transacciones, CHECKs e índices. `mysql2/promise` con consultas parametrizadas es suficiente y transparente.

**No se usa TypeScript:** el frontend ya es JavaScript y el equipo no lo adoptó. La validación con Zod y JSDoc cubre el contrato sin cambiar el stack.

**Express 5:** se adopta porque propaga rechazos de promesas al error handler y evita un wrapper manual. Si el equipo prefiere Express 4, debe agregar `asyncHandler` a todos los controllers.

### 7.5. Mapa de módulos

| Módulo | Servicio | Repositorio | Responsabilidad |
|---|---|---|---|
| Auth | `auth.service` | `users.repository`, `auth-tokens.repository` | Registro, login, logout, perfil y contraseña |
| Users | `users.service` | `users.repository` | Administración de usuarios, roles y activación |
| Veterinarians | `veterinarians.service` | `users.repository` | Proyección mínima de veterinarios y disponibilidad |
| Pets | `pets.service` | `pets.repository` | Ownership, CRUD y baja lógica |
| Appointments | `appointments.service` | `appointments.repository` | Agenda, estados, solapamiento y sesiones |
| Availability | `availability.service` | `appointments.repository` | Cálculo de slots libres |
| Treatments | `treatments.service` | `treatments.repository` | Plan, progreso y eliminación transaccional |
| Payments | `payments.service` | `payments.repository` | Alta, edición, eliminación y saldo |
| Reports | `reports.service` | `reports.repository` | Métricas y balance |
| Health | — | `config/db` | Verificación directa de MySQL |

### 7.6. Reglas de diseño para evitar duplicación

1. La lógica de solapamiento vive en `domain/rules/appointment.rules.js` y se usa tanto en `POST` como en `PATCH` y en disponibilidad.
2. La lógica de transición de estados vive en `domain/rules/appointment.rules.js` y `treatment.rules.js`.
3. El cálculo de saldo se hace en SQL (`reports.repository`/`payments.repository`) y se reutiliza en el detalle del turno.
4. La autorización por rol se declara en rutas con `requireRole(...roles)`; el ownership se valida en el servicio porque requiere consultar el recurso.
5. Los DTO se construyen en una sola función por entidad (`toPublicUser`, `toPublicPet`, etc.) para que todos los endpoints devuelvan la misma forma.
6. Los errores de dominio se lanzan como `AppError` con `code` estable; los controladores no inventan mensajes.

---

## 8. Convenciones HTTP y contrato de comunicación

### 8.1. Base URL y headers

- Base: `http://localhost:3000/api` (demo local).
- `Content-Type: application/json; charset=utf-8` en requests con body.
- Cookie `access_token` HttpOnly en endpoints protegidos.
- `X-CSRF-Token` en escrituras web.
- `X-Request-Id` se devuelve en todas las respuestas; si el cliente lo envía, se respeta un valor válido.
- El frontend usa `withCredentials` para enviar y recibir cookies.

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
| `200 OK` | GET/PATCH/PUT exitoso con body | Perfil actualizado |
| `201 Created` | POST que crea un recurso | Turno creado |
| `204 No Content` | DELETE lógico o acción sin body | Mascota desactivada |
| `400 Bad Request` | JSON malformado | Body con sintaxis inválida |
| `401 Unauthorized` | Sesión ausente, inválida o expirada | Sin cookie `access_token` |
| `403 Forbidden` | Rol insuficiente, cuenta desactivada, operación no permitida | Cliente intenta listar usuarios |
| `404 Not Found` | Recurso inexistente o fuera del alcance del usuario | Mascota de otro cliente |
| `409 Conflict` | Solapamiento, duplicado, transición inválida, pago excedido, concurrencia | Slot ocupado |
| `422 Unprocessable Content` | Body, query o path bien formados pero inválidos | Duración no múltiplo de 30; fecha pasada |
| `500 Internal Server Error` | Error inesperado | Fallo no controlado |
| `503 Service Unavailable` | MySQL no disponible | Health check falla |

**Criterio 400 vs 422:** 400 se reserva para JSON malformado; 422 se usa para errores de Zod o de dominio (path param inválido, tipo incorrecto, duración 25, fecha pasada).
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

Respuesta: `meta.page`, `meta.limit`, `meta.total`, `meta.totalPages`. El `total` se obtiene con `COUNT(*)` sobre la misma condición. Excepciones: `GET /users` devuelve `data.users` sin `meta`, y `GET /veterinarians` devuelve un array sin paginación.

**Ordenamiento seguro:** solo se aceptan campos de una whitelist por endpoint. Nunca se interpola `sort`/`order` directamente en SQL.

**Búsqueda:** `LIKE ?` con `%término%`; se escapan `%` y `_`. Se aplica a nombre, email, etc., según el recurso.

### 8.6. Fechas, horas, zonas y dinero

| Dato | Formato | Zona |
|---|---|---|
| `appointmentDate` | `YYYY-MM-DD` | Fecha local de la clínica |
| `appointmentTime` | `HH:mm` | Hora local de la clínica |
| `durationMinutes` | entero | Minutos |
| `createdAt`, `updatedAt` | `YYYY-MM-DD HH:mm:ss` | UTC, string devuelto por MySQL |
| `paymentDate` entrada | ISO 8601 con offset (`Z` o `±hh:mm`) | Se convierte a UTC |
| `paymentDate` salida | `YYYY-MM-DD HH:mm:ss` | UTC |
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
| `DELETE` lógico | Sí | Repetir deja `active=false` |
| `POST /appointments` | No | Cada POST crea un turno; el solapamiento evita duplicados exactos |
| `POST /payments` | No | Cada POST crea un pago; el saldo evita exceder |
No se implementa `Idempotency-Key` en esta versión.

### 8.9. CORS

Orígenes permitidos en demo:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:4173` (preview de Vite)

Métodos: `GET, POST, PATCH, PUT, DELETE, OPTIONS`.  
Headers permitidos: `Content-Type, X-CSRF-Token, X-Request-Id`.  
Headers expuestos: `ETag`, `X-Request-Id`.  
`credentials: true` porque la web usa cookie HttpOnly.  
En producción, `CORS_ORIGIN` es una lista separada por comas.

---

## 9. Seguridad, autenticación y autorización

### 9.1. Modelo de seguridad

PataSana usa **JWT propio** como mecanismo de autenticación web y **MySQL** como fuente de verdad del perfil, rol y estado. La API emite el JWT al iniciar sesión y lo envía en una cookie HttpOnly.

```mermaid
sequenceDiagram
    participant C as Cliente web
    participant A as Express API
    participant D as MySQL

    C->>A: POST /api/auth/login { email, password }
    A->>D: SELECT usuario por email
    D-->>A: password_hash, role, active
    A->>D: INSERT auth_tokens (jti, sha256)
    A-->>C: 200 { user } + Set-Cookie access_token / csrf_token
    C->>A: Request con cookie access_token
    A->>D: SELECT token y usuario
    A->>A: autorización por rol y ownership
    A-->>C: 200/201
```

### 9.2. Obtención y envío del token

- El cliente envía email y contraseña a `POST /api/auth/login`.
- La API valida bcrypt y emite un JWT firmado.
- El JWT viaja en la cookie `access_token` con `HttpOnly`.
- El navegador la envía automáticamente en cada request a `/api`.
- El cliente no lee ni guarda el access token.
- Para escrituras, el cliente envía `X-CSRF-Token` leyendo la cookie `csrf_token`.

### 9.3. Verificación en Express

```js
// middlewares/auth.js
const token = req.cookies?.[env.cookie.accessName];
const decoded = jwt.verify(token, env.jwt.secret, {
  algorithms: ['HS256'],
  issuer: env.jwt.issuer,
  audience: env.jwt.audience,
});
```

Luego se valida:

- `decoded.token_type === 'web'`.
- `decoded.jti` y `decoded.sub`.
- Existencia del token en `auth_tokens`.
- `stored.token_hash === sha256(token)`.
- Usuario activo en MySQL.

### 9.4. Middleware de autenticación

Pasos:

1. Leer la cookie `access_token`; si falta, `401 UNAUTHORIZED`.
2. Verificar firma, emisor, audiencia y expiración.
3. Si el token es inválido, `401 INVALID_TOKEN`.
4. Buscar el token por `jti` en `auth_tokens`.
5. Comparar `token_hash` con `sha256(token)`.
6. Buscar el usuario por `sub`.
7. Si `active=false`, `403 ACCOUNT_DISABLED`.
8. Adjuntar `req.user` y `req.auth = { provider: 'web', jti }`.
9. Continuar.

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
| `GET /health` | P | P | P | P |
| `GET /auth/me` | ✅ | ✅ | ✅ | ✅ |
| `PATCH /auth/me` | ✅ | ✅ | ✅ | ✅ |
| `GET /users` | ❌ | 🟡 solo clientes | 🟡 solo clientes | ✅ |
| `POST /users` | ❌ | ❌ | ❌ | ✅ |
| `PATCH /users/:id` | ❌ | ❌ | ❌ | ✅ |
| `GET /veterinarians` | ✅ | ✅ | ✅ | ✅ |
| `GET /veterinarians/:id/availability` | ✅ | ✅ | ✅ | ✅ |
| `GET /pets` | 🟡 propios | 👁 todos | 👁 todos | 👁 todos |
| `POST /pets` | 🟡 propios | ❌ | ❌ | ✅ |
| `GET /pets/:id` | 🟡 propio | 👁 | 👁 | 👁 |
| `PUT /pets/:id` | 🟡 propio | ❌ | ❌ | ✅ |
| `DELETE /pets/:id` | 🟡 propio | ❌ | ❌ | ✅ |
| `GET /appointments` | 🟡 propios | 🟡 asignados | 👁 todos | 👁 todos |
| `POST /appointments` | 🟡 propio, pending | 🟡 solo sesiones propias | ✅ | ✅ |
| `GET /appointments/:id` | 🟡 propio | 🟡 asignado | 👁 | 👁 |
| `PUT /appointments/:id` | ❌ | 🟡 propio | ✅ | ✅ |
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
| `PATCH /payments/:id` | ❌ | ❌ | ✅ | ✅ |
| `DELETE /payments/:id` | ❌ | ❌ | ✅ | ✅ |
| `GET /reports/summary` | ❌ | ❌ | ❌ | ✅ |

**Matices de la matriz:** en turnos, `admin`, `receptionist` y el `veterinarian` asignado pueden marcar un turno `confirmed` como `completed` registrando `notes`; el veterinario solo opera sus propios turnos, mientras que recepción y admin operan cualquiera. Recepción y admin también reprograman y cambian importes; el cliente solo puede cancelar sus propios turnos `pending/confirmed` antes del inicio. En tratamientos, `receptionist` y `admin` tienen ABM completo y el veterinario solo opera los propios. En mascotas, la actualización es `PUT` y la baja es lógica mediante `DELETE`. En pagos, recepción y admin pueden registrar, editar y eliminar; el cliente solo consulta los de sus turnos.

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

Cuando el recurso existe pero pertenece a otro usuario, se devuelve `404 NOT_FOUND` para no filtrar existencia. Cuando el rol simplemente no tiene permitida la operación, se devuelve `403 FORBIDDEN`.

### 9.8. Alta y ciclo de vida de usuarios

#### Registro público

1. El cliente envía nombre, apellido, email, contraseña y teléfono a `POST /api/auth/register`.
2. La API valida los datos y el email libre.
3. La API hashea la contraseña con bcrypt.
4. Inserta `users` con `role='client'`, `active=true`.
5. Devuelve el perfil creado.
6. El cliente inicia sesión con `POST /api/auth/login`.

#### Creación administrativa

`admin` envía `POST /api/users` con email, nombres, contraseña, rol y teléfono. La API:

1. Valida rol permitido, email libre y contraseña.
2. Hashea la contraseña con bcrypt.
3. Inserta el perfil en MySQL.
4. Devuelve `201` sin contraseña.

#### Cambio de rol / desactivación

- Solo admin.
- `PATCH /api/users/:id` con `role` o `active`.
- Si `active=false`, se actualiza MySQL y se revocan las sesiones del usuario.
- No se puede cambiar el rol propio.
- La UI de administración bloquea desactivar al último admin activo o a uno mismo, pero el backend **no replica actualmente la validación del último admin**. Es una deuda técnica conocida.

#### Contraseñas

- El usuario cambia su contraseña desde el perfil con la contraseña actual.
- La API no recibe ni devuelve contraseñas en las respuestas.
- La DB guarda únicamente `password_hash` con bcrypt.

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
- `requestId` en todas las respuestas mediante `X-Request-Id`.
- No hay timeout de servidor ni de queries configurado en esta versión.

### 9.11. Manejo seguro de errores y logs

- `AppError` con `status`, `code`, `message`, `details`, `isOperational`.
- El error handler central:
  - mapea `SyntaxError` de JSON a `400 INVALID_JSON`;
  - mapea `ER_DUP_ENTRY` a `409 DUPLICATE`;
  - mapea `ER_NO_REFERENCED_ROW_2` a `422 INVALID_REFERENCE`;
  - en `NODE_ENV=production`, no devuelve stack ni mensaje interno para errores 500;
  - registra errores 500 con `requestId`, ruta, método y el error.
- El logging se limita a `X-Request-Id` y `console.error` para errores 500.
- No se loguean tokens, cookies ni contraseñas.

### 9.12. Modelo de amenazas

| Amenaza | Mitigación |
|---|---|
| Robo de cookie JWT | HTTPS, expiración corta, `HttpOnly`, no loguear y revocación en `auth_tokens` |
| IDOR (acceder a recursos ajenos) | Ownership en servicios; 404 para recursos fuera de alcance |
| Escalada de rol | Rol desde MySQL; solo admin asigna roles; body ignorado |
| Inyección SQL | Consultas parametrizadas; whitelist de ordenamiento |
| Doble reserva concurrente | Transacción + bloqueo del veterinario + consulta de solapamiento |
| Pago excedido | Transacción + suma de pagos + CHECK de negocio |
| Enumeración de IDs | 404 para recursos ajenos; IDs no secuenciales no son requisito |
| CORS mal configurado | Allowlist explícita; sin `*` con credenciales |
| Fuga de secretos | `.env` fuera de Git; `.gitignore` |
| Errores verbosos | Error handler central; sin stack/SQL en producción |
| Contraseñas en logs | La API nunca las recibe; redacción adicional |
| CSRF | Cookie `csrf_token` + header `X-CSRF-Token` en escrituras |

### 9.13. Sesión expirada en el frontend

El cliente Axios del frontend detecta los errores de sesión:

- `401 UNAUTHORIZED`
- `401 INVALID_TOKEN`
- `401 TOKEN_REVOKED_OR_EXPIRED`
- `403 ACCOUNT_DISABLED` en una request protegida

Ante uno de ellos:

1. Ejecuta `window.location.replace('/')`.
2. No deja que la promesa llegue al `catch` de la pantalla, para evitar mensajes técnicos en la UI.
3. El usuario vuelve al inicio sin sesión.

Se excluyen de esta redirección:

- `POST /auth/login`.
- `POST /auth/register`.
- `POST /auth/logout`.
- `GET /auth/me` durante la comprobación inicial.

Los errores de credenciales incorrectas y de contraseña actual incorrecta se muestran en sus formularios.

---

## 10. Especificación de endpoints

### 10.0. Convenciones comunes

- Base: `/api`.
- Todos los endpoints protegidos requieren la cookie `access_token`.
- Las respuestas JSON usan el envelope de §8.2/§8.3.
- Los IDs de ruta son enteros positivos; si no, `422 VALIDATION_ERROR`.
- Los cuerpos JSON inválidos producen `400 INVALID_JSON`.
- Los campos desconocidos se rechazan con `422 VALIDATION_ERROR` y `details` cuando el validador usa `.strict()`.
- Las fechas y horas siguen §8.6.
- Los errores de negocio usan los códigos del catálogo de §11.4.
- Los endpoints de listado aceptan paginación, filtros y ordenamiento según §8.5.
- Ningún endpoint devuelve `passwordHash` ni contraseñas.

---

### 10.1. Autenticación y perfil

#### 10.1.1. Registro e inicio de sesión web

**Método HTTP:** `POST`  
**Endpoints:** `/api/auth/register` y `/api/auth/login`

##### Registro

**Descripción:** crea un usuario web con rol `client` y contraseña bcrypt.

**Autenticación:** pública.  
**Headers:** `Content-Type: application/json`, `Accept: application/json`.

**Request Body:**

```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "email": "juan@example.com",
  "password": "unaClaveSegura123",
  "phone": "3511234567"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `firstName` | string | Sí | 1–100 |
| `lastName` | string | Sí | 1–100 |
| `email` | string | Sí | Formato válido, único, ≤ 255 |
| `password` | string | Sí | 8–72 |
| `phone` | string | No | ≤ 30 |

**Flujo:**
1. Validar body.
2. Verificar email libre en MySQL.
3. Hashear la contraseña con bcrypt.
4. Insertar `users` con `role='client'`, `active=true`.
5. Devolver `201` con el perfil, sin contraseña.

**Errores:** `409 EMAIL_IN_USE`, `422 VALIDATION_ERROR`, `500`.

##### Login

**Descripción:** valida email y contraseña, emite JWT y setea cookies.

**Autenticación:** pública.

**Request Body:**

```json
{
  "email": "juan@example.com",
  "password": "unaClaveSegura123"
}
```

**Flujo:**
1. Buscar usuario por email.
2. Comparar la contraseña con `password_hash`.
3. Verificar `active=true`.
4. Generar `jti` y firmar el JWT.
5. Guardar `sha256(token)` en `auth_tokens`.
6. Setear `access_token` y `csrf_token`.
7. Devolver `{ user, csrfToken }`.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 15,
      "firstName": "Juan",
      "lastName": "Pérez",
      "email": "juan@example.com",
      "phone": "3511234567",
      "role": "client",
      "active": true,
      "createdAt": "2026-11-29 12:00:00",
      "updatedAt": "2026-11-29 12:00:00"
    },
    "csrfToken": "..."
  }
}
```

**Errores:** `401 INVALID_CREDENTIALS`, `403 ACCOUNT_DISABLED`, `422 VALIDATION_ERROR`.

**Efectos:** crea un `User` en el registro y una sesión web en el login.  
**Persistencia:** `INSERT users`; `INSERT auth_tokens`.  
**Consideraciones:** el JWT viaja en la cookie `access_token`; la cookie `csrf_token` se usa para escrituras.

---

#### 10.1.2. Obtener perfil propio

**Método HTTP:** `GET`  
**Endpoint:** `/api/auth/me`  
**Descripción:** devuelve el perfil, rol y estado del usuario autenticado.

**Autenticación:** requerida.  
**Autorización:** cualquier usuario con perfil activo.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** cookie válida; perfil existente; usuario activo.

**Flujo de ejecución:**
1. `authenticateWeb` verifica el JWT y carga `req.user`.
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
    "createdAt": "2026-11-29 12:00:00",
    "updatedAt": "2026-11-29 12:00:00"
  }
}
```

**Respuestas de error:** `401 UNAUTHORIZED`, `401 INVALID_TOKEN`, `403 ACCOUNT_DISABLED`, `500 INTERNAL_ERROR`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por `id` con `JOIN`/mapeo.  
**Consideraciones:** si no hay sesión válida, el frontend redirige silenciosamente a `/` y no muestra el mensaje técnico de autenticación.

---

#### 10.1.3. Actualizar perfil propio

**Método HTTP:** `PATCH`  
**Endpoint:** `/api/auth/me`  
**Descripción:** permite editar nombre, apellido y teléfono propios.

**Autenticación:** requerida.  
**Autorización:** cualquier usuario activo; solo sus propios datos.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Content-Type`, `X-CSRF-Token`, `Accept`.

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
- `email`, `role` y `active` prohibidos (`422 FORBIDDEN_FIELD`).
- No se permiten strings vacíos en nombres.
- No se puede modificar otro usuario por esta ruta.

**Flujo:** validar → `UPDATE users SET ... WHERE id = req.user.id` → devolver DTO actualizado.

**Respuesta exitosa:** `200 OK` con el perfil actualizado.

**Errores:** `401`, `403 ACCOUNT_DISABLED`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** modifica `User`.  
**Persistencia:** `UPDATE` por `id`; `updated_at` automático.  
**Consideraciones:** el email no se modifica desde esta ruta.

---

### 10.2. Usuarios

#### 10.2.1. Listar usuarios

**Método HTTP:** `GET`  
**Endpoint:** `/api/users`  
**Descripción:** lista usuarios con filtros. `admin` ve todos; `receptionist` y `veterinarian` solo clientes con campos acotados.

**Autenticación:** requerida.  
**Autorización:** `admin`; `receptionist` y `veterinarian` con `role=client` forzado.

**Parámetros de ruta:** ninguno.

**Query parameters:**

| Parámetro | Tipo | Default | Reglas |
|---|---|---|---|
| `role` | enum | — | `client`, `veterinarian`, `receptionist`, `admin`; roles no admin solo pueden pedir `client` |
| `active` | boolean | — | `true`/`false` |
| `search` | string | — | Busca en nombre, apellido y email |
| `limit` | entero | 100 | 1–100; el repositorio lo acota |
| `offset` | entero | 0 | ≥ 0 |

**Headers:** `Cookie: access_token`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** los roles no admin solo pueden consultar clientes; `active` se interpreta como booleano; `limit` y `offset` se acotan en el repositorio. La ruta no tiene un esquema Zod específico y un `role` inválido simplemente no devuelve resultados.

**Flujo:**
1. Autorizar rol.
2. Si no es admin, forzar `role=client`.
3. Construir `WHERE` parametrizado con filtros.
4. Ejecutar `SELECT` con `LIMIT` y `OFFSET`.
5. Mapear a DTO sin `passwordHash`; recepción recibe datos de contacto y veterinario un DTO mínimo.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": 15,
        "firstName": "Juan",
        "lastName": "Pérez",
        "email": "juan@example.com",
        "phone": "3511234567",
        "role": "client",
        "active": true,
        "createdAt": "2026-11-29 12:00:00"
      }
    ]
  }
}
```

**Errores:** `401`, `403 FORBIDDEN`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con filtros y `LIMIT/OFFSET`; no se devuelve `meta` de paginación.  
**Consideraciones:** no se expone `passwordHash`; el receptionist recibe solo clientes y campos de contacto. El frontend consume `data.users`.

---

#### 10.2.2. Crear usuario

**Método HTTP:** `POST`  
**Endpoint:** `/api/users`  
**Descripción:** crea una cuenta web y su perfil en MySQL. Solo `admin`.

**Autenticación:** requerida.  
**Autorización:** `admin`.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Content-Type`, `X-CSRF-Token`, `Accept`.

**Request Body:**

```json
{
  "email": "veterinario@patasana.com",
  "firstName": "Marcos",
  "lastName": "Di Filippo",
  "phone": "3511234567",
  "role": "veterinarian",
  "password": "unaClaveSegura123"
}
```

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `email` | string | Sí | Formato válido, ≤ 255, único |
| `firstName` | string | Sí | 1–100 |
| `lastName` | string | Sí | 1–100 |
| `phone` | string | No | ≤ 30 |
| `role` | enum | No | Default `client`; valores permitidos |
| `password` | string | Sí | 8–72; se guarda con bcrypt y no se devuelve |

**Validaciones:** email único en MySQL; rol permitido; password mínima; nombres válidos.

**Flujo:**
1. Validar body y rol.
2. Verificar email libre en MySQL.
3. Hashear la contraseña con bcrypt.
4. Insertar el perfil en MySQL.
5. Devolver `201` sin contraseña.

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
    "createdAt": "2026-11-29 12:10:00",
    "updatedAt": "2026-11-29 12:10:00"
  }
}
```

**Errores:** `401`, `403 FORBIDDEN`, `409 EMAIL_IN_USE`, `422 VALIDATION_ERROR`, `500`.

**Efectos:** crea `User` en MySQL.  
**Persistencia:** `INSERT users`; la contraseña se guarda como hash bcrypt.  
**Consideraciones:** no se crea ninguna cuenta externa; el usuario queda habilitado para login web.

---

#### 10.2.3. Actualizar usuario

**Método HTTP:** `PATCH`  
**Endpoint:** `/api/users/:id`  
**Descripción:** actualiza datos, rol o estado de un usuario. Solo `admin`.

**Autenticación:** requerida.  
**Autorización:** `admin`.

**Parámetros de ruta:** `id` entero > 0.

**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Content-Type`, `X-CSRF-Token`, `Accept`.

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
| `email` | — | Prohibido | `422 VALIDATION_ERROR` |

Debe enviarse al menos un campo.

**Validaciones:**
- No cambiar el rol propio (`409 SELF_ROLE_CHANGE`).
- La UI bloquea desactivar al último admin activo, pero el backend no lo valida actualmente.
- Si `active` cambia, revocar las sesiones del usuario.
- Si el rol cambia, no se modifican datos históricos.

**Flujo:**
1. Verificar que el usuario exista.
2. Aplicar la regla de rol propio.
3. `UPDATE users` en MySQL.
4. Si cambió `active=false`, revocar tokens.
5. Devolver DTO actualizado.

**Respuesta exitosa:** `200 OK` con el usuario.

**Errores:** `401`, `403`, `404`, `409 SELF_ROLE_CHANGE`, `422`, `500`.

**Efectos:** modifica `User` y puede revocar sesiones.  
**Persistencia:** `UPDATE users`; `updated_at` automático.  
**Consideraciones:** el rol y el estado se leen siempre desde MySQL.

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

**Headers:** `Cookie: access_token`, `Accept`.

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
**Consideraciones:** no se exponen email, teléfono ni `passwordHash` a clientes.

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
| `excludeAppointmentId` | entero | No | — | Excluye un turno del cálculo; solo staff y debe pertenecer al veterinario/fecha |

**Headers:** `Cookie: access_token`, `Accept`.

**Request Body:** no aplica.

**Validaciones:**
- Veterinario existente, activo y con rol `veterinarian`.
- Fecha válida; cliente no puede consultar fechas pasadas.
- Duración válida.
- El cierre no puede superar 17:30.
- `excludeAppointmentId`, si se informa, debe existir, pertenecer al veterinario/fecha y el solicitante debe ser staff; un veterinario solo puede excluir un turno propio.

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

**Errores:** `401`, `403`, `404 VETERINARIAN_NOT_FOUND`, `422 VALIDATION_ERROR`/`PAST_DATE_NOT_ALLOWED`/`INVALID_DURATION`/`INVALID_EXCLUDE_APPOINTMENT`, `500`.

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

**Headers:** `Cookie: access_token`, `Accept`.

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
      "createdAt": "2026-11-20 10:00:00",
      "updatedAt": "2026-11-20 10:00:00"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
}
```

**Errores:** `401`, `403`, `422`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` con `JOIN users` y filtros.

---

#### 10.4.2. Crear mascota

**Método HTTP:** `POST`  
**Endpoint:** `/api/pets`  
**Descripción:** registra una mascota. El cliente la crea para sí mismo; el admin puede crearla para un cliente (extensión administrativa). Recepción y veterinario no crean mascotas en esta versión.

**Autenticación:** requerida.  
**Autorización:** `client` (propia), `admin`. Veterinario y receptionist no crean mascotas.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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

**Errores:** `401`, `403`, `422 INVALID_PET_OWNER`/`VALIDATION_ERROR`, `500`.

**Efectos:** crea `Pet`.  
**Persistencia:** `INSERT pets`; FK `owner_id`.  
**Consideraciones:** un cliente no puede asignar la mascota a otro dueño.

---

#### 10.4.3. Obtener mascota

**Método HTTP:** `GET`  
**Endpoint:** `/api/pets/:id`  
**Descripción:** devuelve el detalle de una mascota.

**Autenticación:** requerida.  
**Autorización:** dueño; vet/receptionist/admin.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia y ownership.

**Flujo:** buscar por ID con `JOIN users` → verificar alcance → DTO.

**Respuesta exitosa:** `200 OK` con la mascota.

**Errores:** `400`, `401`, `403`, `404 NOT_FOUND`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por PK.
**Consideraciones:** para un cliente, una mascota ajena devuelve `404` para no revelar existencia.

---

#### 10.4.4. Actualizar mascota

**Método HTTP:** `PUT`  
**Endpoint:** `/api/pets/:id`  
**Descripción:** reemplaza los datos editables de una mascota.

**Autenticación:** requerida.  
**Autorización:** dueño; `admin`. Recepción y veterinario no editan datos administrativos en esta versión.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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
**Consideraciones:** `PUT` requiere enviar todos los campos editables, incluso aquellos cuyo valor sea `null`. La reactivación de una mascota solo la puede realizar un administrador.

---

#### 10.4.5. Dar de baja mascota

**Método HTTP:** `DELETE`  
**Endpoint:** `/api/pets/:id`  
**Descripción:** baja lógica (`active=false`). No borra el registro.

**Autenticación:** requerida.  
**Autorización:** dueño o `admin`.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Accept`.

**Request Body:** no aplica.

**Validaciones:**
- Mascota existente y del dueño (o admin).
- Si ya está inactiva, `204` idempotente.
- Si tiene turnos futuros `pending/confirmed`, `409 PET_HAS_FUTURE_APPOINTMENTS`.
- No se borra físicamente.

**Flujo:** buscar → verificar turnos futuros → `UPDATE pets SET active=0` → `204`.

**Respuesta exitosa:** `204 No Content`.

**Errores:** `400`, `401`, `403`, `404`, `409 PET_HAS_FUTURE_APPOINTMENTS`, `500`.

**Efectos:** `Pet.active=false`; el historial se conserva.
**Persistencia:** `UPDATE` lógico.  
**Consideraciones:** la baja no cancela turnos pasados ni tratamientos; solo impide nuevas operaciones.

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

**Headers:** `Cookie: access_token`, `Accept`.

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
      "createdAt": "2026-11-29 12:30:00",
      "updatedAt": "2026-11-29 12:30:00"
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
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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
**Headers:** `Cookie: access_token`, `Accept`.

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
      { "id": 8, "amount": 5000, "method": "cash", "paymentDate": "2026-12-02 12:05:00" }
    ],
    "billing": { "amount": 10000, "paid": 5000, "balance": 5000 },
    "createdAt": "2026-11-29 12:30:00",
    "updatedAt": "2026-12-02 12:05:00"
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
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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
- **Receptionist:** cualquier turno. Puede confirmar, completar (con `notes` no vacío), cancelar, reprogramar, cambiar veterinario/motivo/importe y enviar `notes`.
- **Admin:** igual que recepción. Puede marcar turnos `confirmed` como `completed` registrando `notes`.

**Validaciones:**
- Transición permitida (§4.5).
- Si se reprograma o cambia veterinario, revalidar solapamiento excluyendo el turno actual (`id <> ?`).
- Si se cambia `amount`, no puede ser menor a `SUM(payments.amount)` → `409 AMOUNT_BELOW_PAID`.
- Si se cancela y hay pagos, `409 APPOINTMENT_HAS_PAYMENTS`.
- Si el cliente cancela después del inicio, `409 CANCELLATION_NOT_ALLOWED`.
- Si se completa, `notes` no vacío para cualquier rol autorizado → `422 NOTES_REQUIRED`.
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
| `422` | `NOTES_REQUIRED` | El turno se completa sin notas |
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
**Autorización:** `veterinarian`, `receptionist` y `admin`. El veterinario solo puede reemplazar sus propios turnos.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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

**Efectos:** reemplaza los datos del turno. No elimina pagos. El veterinario asignado solo puede operar sobre sus propios turnos.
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
**Headers:** `Cookie: access_token`, `Accept`.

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

**Headers:** `Cookie: access_token`, `Accept`.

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
      "createdAt": "2026-11-01 09:00:00",
      "updatedAt": "2026-11-20 10:00:00"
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
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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
**Headers:** `Cookie: access_token`, `Accept`.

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
    "createdAt": "2026-11-01 09:00:00",
    "updatedAt": "2026-11-20 10:00:00"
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
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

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
**Headers:** `Cookie: access_token`, `Accept`.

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

**Headers:** `Cookie: access_token`, `Accept`.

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
      "paymentDate": "2026-12-02 12:05:00",
      "registeredById": 3,
      "registeredBy": { "id": 3, "firstName": "Gianluca", "lastName": "Vilca" },
      "createdAt": "2026-12-02 12:05:00"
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
**Headers:** `Cookie: access_token`, `Content-Type`, `Accept`.

**Request Body:**

```json
{
  "appointmentId": 101,
  "amount": 5000,
  "method": "cash",
  "paymentDate": "2026-12-02 12:05:00"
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
    "paymentDate": "2026-12-02 12:05:00",
    "registeredById": 3,
    "createdAt": "2026-12-02 12:05:00"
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
| `422` | `VALIDATION_ERROR` / `FORBIDDEN_FIELD` | Datos inválidos |
| `500` | `INTERNAL_ERROR` | Error inesperado |

**Efectos:** crea `Payment`; actualiza el saldo calculado.  
**Persistencia:** `INSERT payments`; bloqueo del turno y suma en la misma transacción.  
**Consideraciones:** no se permiten pagos negativos ni devoluciones. Recepción y admin pueden editar o eliminar pagos; el cliente solo consulta. La suma se hace en SQL para evitar floats.

---

#### 10.7.3. Obtener pago

**Método HTTP:** `GET`  
**Endpoint:** `/api/payments/:id`  
**Descripción:** devuelve el detalle de un pago.

**Autenticación:** requerida.  
**Autorización:** dueño del turno; receptionist/admin.

**Parámetros de ruta:** `id` entero > 0.  
**Query parameters:** ninguno.  
**Headers:** `Cookie: access_token`, `Accept`.

**Request Body:** no aplica.

**Validaciones:** existencia y alcance.

**Flujo:** buscar pago con `JOIN appointments/pets` → verificar ownership → DTO.

**Respuesta exitosa:** `200 OK` con el pago.

**Errores:** `400`, `401`, `403`, `404`, `500`.

**Efectos:** ninguno.  
**Persistencia:** `SELECT` por PK con `JOIN`.  
**Consideraciones:** el cliente no ve pagos de otros clientes.

---

#### 10.7.4. Actualizar pago

**Método HTTP:** `PATCH`  
**Endpoint:** `/api/payments/:id`  
**Descripción:** corrige el importe, el método o la fecha de un pago existente.

**Autenticación:** requerida.  
**Autorización:** `receptionist` o `admin`.  
**CSRF:** requerido.

**Parámetros de ruta:** `id` entero > 0.  
**Headers:** `Cookie: access_token`, `Content-Type: application/json`, `X-CSRF-Token`.

**Request Body:**

```json
{
  "amount": 7500,
  "method": "transfer",
  "paymentDate": "2026-12-13T10:30:00-03:00"
}
```

Todos los campos son opcionales, pero debe enviarse al menos uno. `method` acepta `cash`, `transfer` o `card`. `paymentDate` usa ISO 8601 con offset y no puede ser futura.

**Validaciones:** existencia del pago; turno no cancelado; importe mayor que cero y con hasta dos decimales; el nuevo importe no puede hacer que la suma de pagos supere el importe del turno.

**Flujo:** bloquear pago y turno → validar saldo → actualizar → commit.

**Respuesta exitosa:** `200 OK` con el pago actualizado.

**Errores:** `400`, `401`, `403`, `404 PAYMENT_NOT_FOUND`, `409 APPOINTMENT_CANCELLED`, `409 PAYMENT_EXCEEDS_BALANCE`, `422`, `500`.

**Efectos:** actualiza el pago y el saldo del turno.  
**Persistencia:** `UPDATE payments` dentro de una transacción.  
**Consideraciones:** el cliente no puede modificar pagos.

---

#### 10.7.5. Eliminar pago

**Método HTTP:** `DELETE`  
**Endpoint:** `/api/payments/:id`  
**Descripción:** elimina un pago registrado.

**Autenticación:** requerida.  
**Autorización:** `receptionist` o `admin`.  
**CSRF:** requerido.

**Parámetros de ruta:** `id` entero > 0.  
**Headers:** `Cookie: access_token`, `X-CSRF-Token`.  
**Request Body:** no aplica.

**Validaciones:** existencia del pago.

**Respuesta exitosa:** `204 No Content`.

**Errores:** `400`, `401`, `403`, `404 PAYMENT_NOT_FOUND`, `500`.

**Efectos:** elimina el pago y recalcula el saldo del turno.  
**Persistencia:** `DELETE FROM payments WHERE id = ?` dentro de una transacción.  
**Consideraciones:** el cliente no puede eliminar pagos.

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

**Headers:** `Cookie: access_token`, `Accept`.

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

### 10.9. Salud

#### 10.9.1. Health check

**Método HTTP:** `GET`  
**Endpoint:** `/api/health`  
**Descripción:** verifica que la API y MySQL estén operativos. **(Extensión de operación;** no es requisito funcional de las consignas, pero facilita la demo y el diagnóstico.)

**Autenticación:** no requerida.  
**Autorización:** pública.

**Parámetros de ruta:** ninguno.  
**Query parameters:** ninguno.  
**Headers:** `Accept`.

**Request Body:** no aplica.

**Validaciones:** ninguna.

**Flujo:**
1. `SELECT 1` en MySQL.
2. Devolver `200` o `503`.

**Respuesta exitosa:** `200 OK`

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "db": "up",
    "timestamp": "2026-11-29 15:00:00"
  }
}
```

**Errores:** `503 SERVICE_UNAVAILABLE` si DB falla.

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

| HTTP | code | Cuándo |
|---|---|---|
| `400` | `INVALID_JSON` | JSON malformado |
| `400` | `PASSWORD_NOT_CONFIGURED` | La cuenta no tiene contraseña web configurada |
| `401` | `UNAUTHORIZED` | Falta la cookie `access_token` |
| `401` | `INVALID_TOKEN` | Firma, emisor, audiencia o token inválidos |
| `401` | `TOKEN_REVOKED_OR_EXPIRED` | Token vencido o revocado |
| `401` | `INVALID_CREDENTIALS` | Login con email o contraseña incorrectos |
| `401` | `INVALID_CURRENT_PASSWORD` | Cambio de contraseña con la actual incorrecta |
| `403` | `FORBIDDEN` | Rol insuficiente |
| `403` | `ACCOUNT_DISABLED` | `users.active=false` |
| `403` | `CSRF_INVALID` | Falta o no coincide el header CSRF |
| `404` | `NOT_FOUND_ROUTE` | Ruta inexistente |
| `404` | `USER_NOT_FOUND` | Usuario inexistente |
| `404` | `PET_NOT_FOUND` | Mascota inexistente o fuera de alcance |
| `404` | `VETERINARIAN_NOT_FOUND` | Veterinario inexistente o inactivo |
| `404` | `APPOINTMENT_NOT_FOUND` | Turno inexistente o fuera de alcance |
| `404` | `TREATMENT_NOT_FOUND` | Tratamiento inexistente o fuera de alcance |
| `404` | `PAYMENT_NOT_FOUND` | Pago inexistente o fuera de alcance |
| `409` | `DUPLICATE` | Violación de una restricción UNIQUE no específica |
| `409` | `EMAIL_IN_USE` | Email ya registrado |
| `409` | `SELF_ROLE_CHANGE` | Admin intenta cambiar su propio rol |
| `409` | `SLOT_OVERLAP` | Horario ocupado para el veterinario |
| `409` | `INVALID_STATE_TRANSITION` | Transición de estado no permitida |
| `409` | `APPOINTMENT_HAS_PAYMENTS` | Cancelación con pagos registrados |
| `409` | `APPOINTMENT_CANCELLED` | Pago sobre un turno cancelado |
| `409` | `CANCELLATION_NOT_ALLOWED` | Cliente cancela un turno ya iniciado |
| `409` | `AMOUNT_BELOW_PAID` | Importe menor a lo ya pagado |
| `409` | `PAYMENT_EXCEEDS_BALANCE` | Pago superior al saldo del turno |
| `409` | `TREATMENT_SESSIONS_EXCEEDED` | Se superó el total de sesiones |
| `409` | `TREATMENT_NOT_ACTIVE` | Sesión sobre un tratamiento cerrado |
| `409` | `TOTAL_SESSIONS_TOO_LOW` | Total menor a sesiones completadas/agendadas |
| `409` | `PET_HAS_FUTURE_APPOINTMENTS` | Baja de mascota con turnos futuros |
| `422` | `VALIDATION_ERROR` | Error de Zod o de validación de dominio |
| `422` | `INVALID_REFERENCE` | Referencia a una fila inexistente |
| `422` | `FORBIDDEN_FIELD` | Campo no permitido para el rol |
| `422` | `PAST_DATE_NOT_ALLOWED` | Cliente intenta operar con fecha pasada |
| `422` | `INVALID_TIME` | Hora fuera de la grilla de 30 minutos |
| `422` | `INVALID_DURATION` | Duración inválida |
| `422` | `OUT_OF_SCHEDULE` | El turno termina después de las 17:30 |
| `422` | `INVALID_EXCLUDE_APPOINTMENT` | Turno excluido inválido para la disponibilidad |
| `422` | `INVALID_PET_OWNER` | El dueño no es un cliente activo |
| `422` | `OWNER_ID_FORBIDDEN` | Cliente intenta indicar otro dueño |
| `422` | `OWNER_ID_REQUIRED` | Admin no indica dueño al crear mascota |
| `422` | `INVALID_VETERINARIAN` | Veterinario inexistente o inactivo |
| `422` | `VETERINARIAN_ID_FORBIDDEN` | Rol no permitido para indicar veterinario |
| `422` | `VETERINARIAN_ID_REQUIRED` | Falta el veterinario en un tratamiento |
| `422` | `TREATMENT_REQUIRED` | La sesión no indica tratamiento |
| `422` | `TREATMENT_MISMATCH` | Tratamiento no corresponde a mascota/veterinario |
| `422` | `NOTES_REQUIRED` | Se intenta completar un turno sin notas |
| `422` | `INACTIVE_PET` | Se opera con una mascota inactiva |
| `422` | `PASSWORD_MISMATCH` | La nueva contraseña y su confirmación no coinciden |
| `422` | `WEAK_PASSWORD` | La nueva contraseña no cumple el mínimo |
| `500` | `INTERNAL_ERROR` | Error no controlado |
| `503` | `SERVICE_UNAVAILABLE` | MySQL no disponible |

### 11.5. Middleware central de errores

El handler real está en `src/middlewares/error-handler.js`:

- `SyntaxError` de JSON → `400 INVALID_JSON`.
- `ER_DUP_ENTRY` → `409 DUPLICATE`.
- `ER_NO_REFERENCED_ROW_2` → `422 INVALID_REFERENCE`.
- `AppError` → status, code, message y details.
- Error no controlado → `500 INTERNAL_ERROR`.
- En producción, los errores 500 no exponen el mensaje interno.
- Incluye `requestId` en todas las respuestas de error.

### 11.6. Mapeo de errores de MySQL

| Error MySQL | HTTP | code |
|---|---|---|
| `ER_DUP_ENTRY` | `409` | `DUPLICATE` |
| `ER_NO_REFERENCED_ROW_2` | `422` | `INVALID_REFERENCE` |
| Cualquier otro error de MySQL | `500` | `INTERNAL_ERROR` |

No hay reintentos automáticos de deadlocks ni mapeo específico de `ER_ROW_IS_REFERENCED_2`.

### 11.7. 404 de rutas

- Ruta desconocida: `404 NOT_FOUND_ROUTE`.
- No hay un handler explícito de `405 METHOD_NOT_ALLOWED`; una ruta no registrada responde `404`.
- No se devuelve HTML de Express.

---

## 12. Persistencia y base de datos

### 12.1. Motor y esquema

- **Motor:** MySQL 8.0.16+ (el equipo usa MySQL 9.1.0 de WAMP).
- **Engine:** InnoDB.
- **Charset:** `utf8mb4`, collation `utf8mb4_unicode_ci`.
- **Base:** `patasana`.
- **Script canónico:** `backend/script.sql`. Es el único esquema vigente: crea la base, las tablas y el seed.
- **Reset de base:** `script.sql` elimina y recrea `patasana`, crea las tablas y carga el seed completo. Para aplicar cambios de esquema se vuelve a importar el script desde cero.
- **Historial:** no tiene tabla; se deriva.

### 12.2. Tablas

#### `users`

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `BIGINT UNSIGNED` | PK, autoincremental |
| `password_hash` | `VARCHAR(255)` | NOT NULL; bcrypt |
| `first_name` | `VARCHAR(100)` | NOT NULL |
| `last_name` | `VARCHAR(100)` | NOT NULL |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE |
| `phone` | `VARCHAR(30)` | NULL |
| `role` | `ENUM(...)` | NOT NULL, default `client` |
| `active` | `BOOLEAN` | NOT NULL, default TRUE |
| `created_at` | `TIMESTAMP` | default CURRENT_TIMESTAMP |
| `updated_at` | `TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

Todos los usuarios tienen `password_hash`.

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

Se guardan únicamente las sesiones web.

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
| `created_at` | `TIMESTAMP` | default CURRENT_TIMESTAMP |
| `updated_at` | `TIMESTAMP` | ON UPDATE CURRENT_TIMESTAMP |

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

**Lectura correcta de la regla:** el inicio mínimo es 09:00; el fin máximo es 17:30; el inicio debe estar en `HH:00`/`HH:30`; la duración debe ser múltiplo de 30. Por eso, para 30 minutos el último inicio válido es **17:00**, no 17:30. La API y la disponibilidad rechazan un inicio a las 17:30.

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

Completar una sesión **no** modifica automáticamente el estado del tratamiento. El cierre del tratamiento es una funcionalidad separada.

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

#### 12.4.6. Alta de usuario web

```sql
START TRANSACTION;

-- 1. Validar email libre.
-- 2. Hashear la contraseña con bcrypt.
-- 3. Insertar el perfil en MySQL.

COMMIT;
```

#### 12.4.7. Eliminación de turno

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

### 12.7. Setup y seed

- **Script único:** `script.sql` elimina y recrea la base `patasana`, crea las tablas y carga el seed completo.
- **Sin migraciones:** cualquier cambio de esquema se aplica volviendo a importar `script.sql` desde cero.
- **Contenido del seed:** 4 usuarios, 8 mascotas, 4 tratamientos, 14 turnos y 9 pagos.
- **Credenciales demo:** `admin@patasana.com` / `Admin1234`; el resto de los usuarios usa `123456`.
- **Uso:** ejecutar con `npm run db:setup` o desde MySQL Workbench. La operación es destructiva y no debe ejecutarse en producción.

### 12.8. Usuario de base de datos para la API

No usar `root` de WAMP. Crear un usuario con permisos mínimos:

```sql
CREATE USER 'patasana_app'@'localhost' IDENTIFIED BY '<password-segura>';
GRANT SELECT, INSERT, UPDATE, DELETE ON patasana.* TO 'patasana_app'@'localhost';
FLUSH PRIVILEGES;
```

La API no necesita `CREATE`, `ALTER`, `DROP` ni permisos globales. El setup se ejecuta con un usuario administrador separado.

---

## 13. Integraciones y servicios externos

### 13.1. MySQL

| Aspecto | Definición |
|---|---|
| Propósito | Fuente de verdad del dominio |
| Protocolo | TCP local |
| Pool | `mysql2/promise`, `connectionLimit: 10`, `waitForConnections: true` |
| Transacciones | `BEGIN/COMMIT/ROLLBACK` explícitos |
| Timeouts | No configurados en esta versión |
| Errores | Mapeo de `ER_DUP_ENTRY` y `ER_NO_REFERENCED_ROW_2`; el resto responde `500` |
| Seguridad | Usuario con permisos mínimos; consultas parametrizadas |

### 13.2. Servicios no integrados

No se integran pasarelas de pago, laboratorios, email transaccional propio ni almacenamiento externo de archivos.

---

## 14. Requisitos no funcionales

| Categoría | Requisito / decisión |
|---|---|
| Rendimiento | Consultas indexadas, paginación y evitar N+1 con `JOIN`; no se fijan SLA numéricos en el alcance académico |
| Escalabilidad | API stateless; se puede escalar horizontalmente; MySQL es el límite principal |
| Mantenibilidad | Capas explícitas, DTOs centralizados, reglas de dominio puras, tests y revisión manual |
| Modularidad | Un módulo por recurso; servicios y repositorios separados |
| Seguridad | JWT web, roles en MySQL, ownership, Helmet, CORS, CSRF y SQL parametrizado |
| Disponibilidad | Health check, graceful shutdown, pool de conexiones, manejo de errores |
| Consistencia | Transacciones en turnos, tratamientos y pagos; bloqueo de agenda |
| Observabilidad | Request ID y correlación de errores; sin PII/tokens |
| Logging | `X-Request-Id` y `console.error` para errores 500 |
| Trazabilidad | `registered_by_id` en pagos; timestamps; request ID |
| Testing | Unitarios, integración, API, auth, autorización, concurrencia |
| Configuración | `.env` por ambiente; `.env.example` sin secretos |
| Portabilidad | Node 22 LTS; no Docker; MySQL local |
| Idioma | Mensajes de API en español; códigos internos en inglés |

**Criterios concretos adoptados:**

- Body JSON máximo: 100 KB.
- Paginación: 20 por defecto, 100 máximo.
- Pool MySQL: 10 conexiones.
- Sin reintentos automáticos de deadlocks.
- Sin timeout de request configurado.

---

## 15. Testing y calidad

### 15.1. Herramientas

- **Runner:** `node:test` (built-in).
- **Asserts:** `node:assert/strict`.
- **Integración HTTP:** `fetch` contra una instancia de Express levantada con `app.listen(0)`.
- **Cobertura:** no hay herramienta de cobertura configurada.
- **Base de datos de test:** la suite no ejecuta todos los flujos contra una base dedicada; los tests de integración se concentran en contratos de autenticación y respuestas `401`.
- **Comando:** `npm test`.

### 15.2. Estado actual

- **153 tests pasando.**
- **5 archivos de integración:**
  - `tests/integration/auth.test.js`
  - `tests/integration/appointments.test.js`
  - `tests/integration/treatments.test.js`
  - `tests/integration/payments.test.js`
  - `tests/integration/reports.test.js`
- **12 archivos unitarios:**
  - Reglas de agenda, disponibilidad y tratamientos.
  - Validadores Zod de auth, usuarios, mascotas, turnos, tratamientos, pagos, reportes y veterinarios.
  - Utilidades de tokens y middleware de validación.

### 15.3. Alcance

Los tests cubren:

- Endpoints protegidos sin token → `401`.
- Validaciones de entrada y reglas puras.
- Generación y comparación de tokens.
- Transiciones y cálculos de agenda/tratamientos.

No cubren de punta a punta todos los CRUD contra MySQL real ni la concurrencia de turnos con una base dedicada. Esa es una limitación conocida de la suite actual.

### 15.4. Criterios de aceptación

- `npm test` termina en verde.
- Los endpoints restringidos rechazan requests sin token.
- Las reglas de agenda y disponibilidad tienen tests unitarios.
- Los validadores rechazan datos inválidos antes de llegar a la base.
- La documentación de endpoints coincide con las rutas implementadas.

---

## 16. Configuración, ejecución local y operación

### 16.1. Requisitos previos

- Node.js 22 LTS (o 20.19+).
- npm.
- MySQL 8.0.16+ (local: 9.1.0 de WAMP).
- MySQL Workbench.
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

JWT_ACCESS_TOKEN_SECRET=change-this-secret
JWT_ACCESS_TTL_SECONDS=900
JWT_ISSUER=patasana-web
JWT_AUDIENCE=patasana-api
BCRYPT_ROUNDS=12

COOKIE_SECURE=false
COOKIE_SAME_SITE=lax
CORS_ORIGIN=http://localhost:5173

CLINIC_TIMEZONE=America/Argentina/Buenos_Aires
DEFAULT_CONSULTATION_AMOUNT=10000
```

**Seguridad:** `.env` nunca se commitea.

### 16.3. Puesta en marcha de MySQL

1. Iniciar MySQL o WAMP y verificar que escuche en el puerto configurado.
2. Completar `.env` con un usuario que tenga permisos para crear y recrear la base.
3. Ejecutar:

```powershell
npm run db:setup
```

El script `script.sql`:

- Elimina la base `patasana` si existe.
- La recrea.
- Crea las seis tablas, FKs, CHECKs e índices.
- Carga el seed de demostración.

Verificar la base `patasana` y las seis tablas. No hay migraciones.

También se puede ejecutar el script desde MySQL Workbench con un usuario administrador.

> La operación es destructiva. No debe ejecutarse en producción.

### 16.4. Puesta en marcha del backend

```powershell
git clone https://github.com/marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca.git
cd backend_final_pd_difilippo_pinerua_vilca
npm ci
Copy-Item .env.example .env
# completar .env con credenciales locales
npm run db:setup
npm run dev
```

Scripts reales de `package.json`:

```json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js",
    "db:setup": "node scripts/db-setup.js",
    "test": "node --test"
  }
}
```

Verificación:

```powershell
curl http://localhost:3000/api/health
```

### 16.5. Web React

```powershell
git clone https://github.com/marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca.git
cd frontend_final_pd_difilippo_pinerua_vilca
npm ci
Copy-Item .env.example .env
npm run dev
```

Variables recomendadas para desarrollo local:

```dotenv
VITE_API_BASE_URL=/api
VITE_XSRF_COOKIE_NAME=csrf_token
VITE_XSRF_HEADER_NAME=X-CSRF-Token
```

`vite.config.js` tiene un proxy de `/api` hacia `http://localhost:3000`, por lo que el frontend puede usar `/api` sin configurar CORS en local.

Si se usa una URL absoluta, el backend debe incluir el origen del frontend en `CORS_ORIGIN`.

La web ya está integrada con la API: no hay mocks ni pasos de migración pendientes. El backend debe estar corriendo para iniciar sesión.

### 16.6. Usuarios demo

El seed de `script.sql` crea:

| Email | Contraseña | Rol | Nombre |
|---|---|---|---|
| `admin@patasana.com` | `Admin1234` | `admin` | Admin PataSana |
| `cliente@patasana.com` | `123456` | `client` | Daniela Piñerua |
| `veterinario@patasana.com` | `123456` | `veterinarian` | Marcos Di Filippo |
| `recepcion@patasana.com` | `123456` | `receptionist` | Gianluca Vilca |

**No son credenciales reales de producción.**

### 16.7. Operación y troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| `401 UNAUTHORIZED` / `INVALID_TOKEN` | Sesión inexistente, vencida o revocada | El frontend redirige a `/` y hay que iniciar sesión de nuevo |
| `403 ACCOUNT_DISABLED` | `users.active=false` | Reactivar el usuario desde admin |
| `403 CSRF_INVALID` | Falta `X-CSRF-Token` o no coincide con la cookie | Leer `csrf_token` y enviar el header en escrituras |
| `409 SLOT_OVERLAP` | Horario ocupado | Refrescar disponibilidad |
| `422 NOTES_REQUIRED` | Se intenta completar un turno sin notas | Enviar notas de la atención |
| `503 SERVICE_UNAVAILABLE` | MySQL no disponible | Ver health check y logs |
| Error de CORS | Origen no permitido | Agregar el origen a `CORS_ORIGIN` |

---

## 17. Matriz de trazabilidad académica

> **Estado:** evalúa el sistema completo, no solo este documento. La API, el frontend y la base están implementados e integrados. La suite del backend tiene 153 tests pasando. No se marca “cumplido” solo por estar documentado.

### 17.1. Plataformas de Desarrollo (`Final.pdf`)

| Requisito de la consigna | Sección de api.md | Funcionalidad / componente | Estado | Evidencia |
|---|---|---|---|---|
| Crear una API consumible por la app del TP | §7, §10 | API Express con endpoints para todos los recursos | ✅ Implementada | `src/routes`, `src/controllers`, `src/services` |
| Mínimo dos tipos de usuarios | §4.2, §9.6 | 4 roles y matriz de permisos | ✅ Implementado | Roles, ownership y rutas protegidas |
| Seguridad de endpoints restringidos con access token | §9 | JWT web + roles + CSRF | ✅ Implementado | `middlewares/auth.js`, `middlewares/csrf.js` |
| Datos del frontend gestionados por la API | §8, §10, §16.5 | Contratos y frontend integrado | ✅ Implementado | Axios en todas las features; sin mocks |
| Separación frontend/backend | §7, §16 | Dos repositorios y dos carpetas | ✅ Implementado | `frontend/` y `backend/` |
| Frontend de cursada funcionando y mejorado | §16.5 | Web React con agenda, pagos, turnos y usuarios | ✅ Implementado | Build y lint correctos; pruebas funcionales |
| Documento con nombre del proyecto y grupo | §19 | Documento de entrega | ❌ Pendiente | `docu/` vacío; los README identifican proyecto e integrantes |
| Carpetas `frontend/` y `backend/` o URLs | §7.4, §19 | Repositorios GitHub | ✅ Implementado | URLs de ambos repositorios |
| Demo con todos los integrantes | §16 | Guion de demo y usuarios | ⏳ A coordinar | Requiere ensayo presencial |
| El código solo no alcanza: hay que demostrar | §16 | Demo local | ⏳ A coordinar | Requiere recorrido funcional en vivo |

### 17.2. Riesgos de pérdida de puntos

| Riesgo | Impacto | Acción |
|---|---|---|
| Documento de entrega ausente | Alto | Crear el documento final con nombre, integrantes y URLs |
| Demo no ensayada | Alto | Preparar recorrido por rol y ensayar con los tres integrantes |
| Backend no valida el último admin | Medio | La UI lo bloquea; si se quiere garantizar, implementar la regla en el servicio |
| Suite sin cobertura completa de CRUD/DB | Medio | Ampliar tests de integración con MySQL real si se busca mayor robustez |

### 17.3. Criterios para aspirar a la máxima calificación

- La API debe estar funcionando y ser demostrable, no solo documentada.
- Debe haber al menos dos tipos de usuario con permisos distintos y verificables.
- Los endpoints restringidos deben rechazar requests sin token, con token inválido y con rol insuficiente.
- Todos los datos que muestra la web deben provenir de la API; no debe quedar ningún modo mock.
- La separación frontend/backend debe ser real y visible en repos o carpetas.
- La demo debe incluir a los tres integrantes y un recorrido funcional completo.
- El documento de entrega debe existir fuera del repositorio o dentro de `docu/`.

`api.md` habilita los flujos de datos, pero **no reemplaza** la demo del frontend. La máxima calificación exige que la web consuma la API y que el recorrido funcional sea demostrable.

---

## 18. Auditoría final de calidad

### 18.1. Checklist de arquitectura

- [x] La API sigue principios REST y recursos en plural.
- [x] Hay separación routes/controllers/services/repositories/domain.
- [x] Las reglas de negocio no viven en controllers ni routes.
- [x] Hay manejo central de errores.
- [x] Hay validación en capas.
- [x] Hay transacciones para turnos, tratamientos y pagos.
- [x] Hay versionado justificado (sin versión en esta etapa).
- [x] El frontend consume la API mediante Axios.

### 18.2. Checklist de dominio

- [x] Actores y roles identificados.
- [x] Entidades y atributos documentados.
- [x] Relaciones y cardinalidades documentadas.
- [x] Ciclos de vida y transiciones documentados.
- [x] Reglas de negocio con ID y errores.
- [x] Casos de uso principales y secundarios.
- [x] Flujos alternativos y excepciones.
- [x] Historial derivado, sin tabla duplicada.
- [x] Pagos parciales y saldo.

### 18.3. Checklist de endpoints

- [x] Todos los casos de uso tienen endpoints implementados.
- [x] Métodos HTTP apropiados.
- [x] Request/response documentados.
- [x] Códigos HTTP definidos.
- [x] Rutas consistentes.
- [x] Paginación, filtros y ordenamiento.
- [x] Errores específicos por endpoint.
- [x] Efectos y persistencia por endpoint.
- [x] No hay endpoints de acción redundantes.
- [x] CRUD de pagos documentado.

### 18.4. Checklist de seguridad

- [x] Autenticación web JWT documentada.
- [x] Cookies HttpOnly y CSRF.
- [x] Roles desde MySQL.
- [x] Ownership en servicios.
- [x] Matriz de permisos.
- [x] Prevención de inyección SQL.
- [x] CORS, Helmet y CSRF.
- [x] Secretos fuera de Git.
- [x] Errores y logs sin tokens.
- [x] Redirección silenciosa ante sesión expirada.

### 18.5. Checklist de persistencia

- [x] Esquema MySQL documentado.
- [x] FKs, CHECKs, índices y cardinalidades.
- [x] `duration_minutes` y regla de fin ≤ 17:30.
- [x] Solapamiento transaccional.
- [x] Pagos parciales y saldo.
- [x] Seed demo integrado en `script.sql`.
- [x] Script ejecutado y verificado en MySQL.
- [ ] Limpieza automática de `auth_tokens` (no implementada).
- [ ] Validación de último admin en backend (solo UI).

### 18.6. Checklist académico

- [x] Requisitos de PD mapeados.
- [x] Riesgos de puntaje identificados.
- [x] Decisiones justificadas.
- [x] Vacíos explicitados.
- [x] Separación documentado/implementado/pendiente.
- [x] API demostrable end-to-end.
- [x] Frontend integrado sin mocks.
- [ ] Documento de entrega (pendiente).
- [ ] Demo con los tres integrantes (pendiente de coordinación).

### 18.7. Definición de “API terminada”

1. `npm run dev` levanta en `localhost:3000`.
2. `GET /api/health` devuelve `200`.
3. Los endpoints de autenticación, usuarios, mascotas, tratamientos, turnos, disponibilidad, pagos y reportes están implementados con envelope JSON.
4. El login web funciona con los usuarios demo.
5. La matriz de permisos se cumple en el código y en los tests disponibles.
6. La concurrencia de turnos está implementada con transacción y bloqueo.
7. Los pagos parciales y el saldo están implementados.
8. `npm test` pasa en verde con 153 tests.
9. La web consume la API sin mocks.
10. `api.md` se mantiene sincronizado con el código.

---

## 19. Anexos

### 19.1. Ejemplos cURL

> Las requests web usan cookies. Guardar cookies con `-c cookies.txt` y enviarlas con `-b cookies.txt`. Para escrituras, extraer `csrf_token` y enviar `X-CSRF-Token`.

**Registro web**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Juan","lastName":"Pérez","email":"juan@example.com","password":"unaClaveSegura123","phone":"3511234567"}'
```

**Login**

```bash
curl -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@patasana.com","password":"Admin1234"}'
```

**Perfil propio**

```bash
curl -b cookies.txt http://localhost:3000/api/auth/me
```

**Disponibilidad**

```bash
curl -b cookies.txt "http://localhost:3000/api/veterinarians/2/availability?date=2026-12-02&durationMinutes=30"
```

**Crear turno (cliente)**

```bash
CSRF=$(awk '$6 == "csrf_token" {print $7}' cookies.txt)

curl -b cookies.txt -X POST http://localhost:3000/api/appointments \
  -H "X-CSRF-Token: $CSRF" \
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
curl -b cookies.txt -X POST http://localhost:3000/api/payments \
  -H "X-CSRF-Token: $CSRF" \
  -H "Content-Type: application/json" \
  -d '{"appointmentId":101,"amount":5000,"method":"cash"}'
```

**Reporte**

```bash
curl -b cookies.txt "http://localhost:3000/api/reports/summary?from=2026-11-01&to=2026-11-29"
```

### 19.2. Datos de demostración

El seed de `script.sql` contiene:

| Entidad | Cantidad |
|---|---|
| Usuarios | 4 |
| Mascotas | 8 |
| Tratamientos | 4 |
| Turnos | 14 |
| Pagos | 9 |

El seed:

1. Crea los 4 usuarios web en MySQL.
2. Inserta mascotas, tratamientos, turnos y pagos.
3. Respeta las reglas de duración y no solapamiento.
4. No debe ejecutarse en producción.

Credenciales: `admin@patasana.com` / `Admin1234`; el resto de los usuarios usa `123456`.

### 19.3. Registro de decisiones

| ID | Decisión | Estado | Justificación |
|---|---|---|---|
| `D-01` | Autenticación web con JWT propio | Adoptada | Único mecanismo de identidad |
| `D-02` | Roles en MySQL | Confirmada | Fuente de verdad única |
| `D-03` | Base `/api` sin versión | Confirmada | Alcance académico |
| `D-04` | Envelope uniforme | Adoptada | Consistencia del frontend |
| `D-05` | Express 5 + mysql2 + Zod | Adoptada | Stack mínimo y actual |
| `D-06` | Sin ORM | Adoptada | Transparencia SQL/académica |
| `D-07` | Disponibilidad por endpoint | Confirmada | Privacidad del cliente |
| `D-08` | Bloqueo del veterinario en transacción | Adoptada | Evita doble reserva |
| `D-09` | Fechas pasadas solo staff | Adoptada | Registros históricos |
| `D-10` | Pagos parciales con tope | Confirmada | Modelo documentado |
| `D-11` | Seed demo dentro de `script.sql` | Confirmada | Demo local |
| `D-12` | Sin Docker; MySQL local | Confirmada | Restricción del equipo |

### 19.4. Referencias

- `README.md` — alcance funcional, arquitectura y puesta en marcha.
- `database.md` — modelo relacional, `duration_minutes` y `auth_tokens`.
- `AUTH.md` — implementación de autenticación web JWT.
- `script.sql` — esquema físico canónico.
- `consignas/Final.pdf` — consigna de Plataformas de Desarrollo.
- [Frontend final](https://github.com/marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca) — web React integrada.

### 19.5. Documentos que deben mantenerse sincronizados

- `README.md`: alcance funcional y reglas generales.
- `database.md`: tablas, columnas y restricciones.
- `AUTH.md`: contrato implementado de autenticación web.
- `script.sql`: esquema físico canónico.
- `frontend/README.md` del repositorio frontend: contrato de consumo desde la web.

Si cambia el esquema, actualizar `database.md` y `script.sql`. Si cambia el contrato, actualizar `api.md` y el frontend.

### 19.6. Control de cambios

| Versión | Fecha | Cambio |
|---|---|---|
| 1.0 | 29/11/2026 | Especificación inicial completa |
| 1.1 | 30/11/2026 | Implementación inicial de auth web JWT |
| 1.2 | 04/12/2026 | Ajuste de la documentación a la arquitectura web-only |
| 2.0 | 13/12/2026 | Sincronización con API completa, frontend integrado, CRUD de pagos, tests y estado real |

---

**Fin de `api.md`.**

