# PataSana — Documentación de la base de datos

## 1. Dominio

PataSana es un sistema de gestión para una clínica veterinaria. Permite administrar usuarios, mascotas, turnos, tratamientos y pagos, con funcionalidades diferenciadas según el rol de cada usuario.

La base de datos relacional **MySQL** será la fuente de verdad de toda la información propia del negocio.

La autenticación tendrá dos vías:
- **Web:** contraseña propia con bcrypt y JWT emitido por Express. Las sesiones se guardan en `auth_tokens`.
- **Mobile:** Firebase Authentication. `users.firebase_uid` vincula el usuario de MySQL con Firebase.
- Cada usuario de PataSana tendrá un registro en `users`.
- Un usuario puede tener contraseña web, Firebase UID o ambos.
- Los roles y el estado de los usuarios se consultan en MySQL. No se confía en un rol enviado por el cliente ni se utiliza Firestore para almacenar permisos.
- Firestore no almacena usuarios, mascotas, turnos, tratamientos ni pagos.

Firestore queda reservado para información complementaria y flexible, como preferencias y notificaciones. No se duplicarán allí mascotas, turnos, tratamientos, pagos ni fotos de mascotas.

### Roles

- `client`: cliente y dueño de mascotas.
- `veterinarian`: veterinario.
- `receptionist`: personal de recepción.
- `admin`: administrador del sistema.

El historial clínico no será una tabla independiente. Se obtendrá a partir de los turnos realizados y los tratamientos asociados a cada mascota.

## 2. Tablas

La primera versión de la base de datos tendrá seis tablas principales: `users`, `auth_tokens`, `pets`, `appointments`, `treatments` y `payments`.

Todos los identificadores serán `BIGINT UNSIGNED` autoincrementales. Las tablas utilizarán el motor InnoDB para permitir relaciones y transacciones.

### 2.1. `users`

**Descripción:** almacena el perfil de cada usuario que participa en PataSana. Un usuario web tiene contraseña propia. Un usuario mobile se vincula con Firebase Authentication. Un usuario puede tener ambos métodos.

| Atributo | Tipo | Descripción |
|---|---|---|
| `id` | BIGINT UNSIGNED | Identificador interno del usuario. |
| `firebase_uid` | VARCHAR(128) | UID único de Firebase para usuarios mobile; puede ser nulo. |
| `password_hash` | VARCHAR(255) | Hash bcrypt para usuarios web; puede ser nulo. |
| `first_name` | VARCHAR(100) | Nombre del usuario. |
| `last_name` | VARCHAR(100) | Apellido del usuario. |
| `email` | VARCHAR(255) | Correo electrónico del usuario. |
| `email_verified` | BOOLEAN | Indica si el email fue verificado. Default `FALSE`. |
| `phone` | VARCHAR(30) | Teléfono; puede ser nulo. |
| `role` | ENUM | Rol: `client`, `veterinarian`, `receptionist` o `admin`. |
| `active` | BOOLEAN | Indica si el usuario está habilitado en PataSana. |
| `created_at` | TIMESTAMP | Fecha de creación del registro. |
| `updated_at` | TIMESTAMP | Fecha de la última modificación. |

**Relaciones:**
- Un usuario con rol `client` puede tener muchas mascotas.
- Un usuario con rol `veterinarian` puede atender muchos turnos y llevar muchos tratamientos.
- Un usuario puede registrar muchos pagos cuando actúa como personal de recepción o administrador.
- Un usuario puede tener muchos tokens web en `auth_tokens`.

**Constraints (restricciones):**
- `id` es la clave primaria.
- `firebase_uid` es único, pero puede ser nulo.
- `password_hash` puede ser nulo.
- El usuario debe tener `password_hash` o `firebase_uid`; el CHECK `chk_users_auth_method` lo exige.
- `email` es obligatorio y único.
- `email_verified` es obligatorio y por defecto vale `FALSE`.
- `role` solo admite los cuatro roles definidos.
- `active` es obligatorio y por defecto vale `TRUE`.

### 2.1.1. `auth_tokens`

**Descripción:** almacena las sesiones web activas. No almacena tokens mobile. Firebase administra las sesiones mobile.

| Atributo | Tipo | Descripción |
|---|---|---|
| `id` | BIGINT UNSIGNED | Identificador de la sesión. |
| `user_id` | BIGINT UNSIGNED | Usuario dueño de la sesión. |
| `jti` | CHAR(36) | Identificador único del JWT. |
| `token_hash` | CHAR(64) | Hash SHA-256 del JWT; nunca el token crudo. |
| `token_type` | ENUM | `access` o `refresh`. En esta versión se usa `access`. |
| `expires_at` | DATETIME | Fecha UTC de expiración. |
| `revoked_at` | DATETIME | Fecha UTC de revocación; nula si está activo. |
| `created_at` | TIMESTAMP | Fecha de creación. |
| `last_used_at` | DATETIME | Último uso registrado. |
| `user_agent` | VARCHAR(255) | Navegador o cliente; puede ser nulo. |
| `ip` | VARCHAR(45) | IP de origen; puede ser nula. |

**Constraints:**
- `id` es la clave primaria.
- `jti` es único.
- `token_hash` es único.
- `user_id` referencia `users.id` con `ON DELETE CASCADE`.
- Se indexan `user_id`, `expires_at` y `revoked_at`.
- Los tokens vencidos o revocados se eliminan con un job de limpieza.

**Vinculación web/mobile:**
- El registro web crea `password_hash` y deja `firebase_uid` nulo.
- El registro mobile crea `firebase_uid` y deja `password_hash` nulo.
- Si existe un usuario web con el mismo email, el admin debe marcar `email_verified = TRUE`.
- Firebase debe informar `email_verified = true`.
- Solo entonces `register-profile` vincula el `firebase_uid` a la fila existente.

### 2.2. `pets`

**Descripción:** almacena las mascotas registradas en la veterinaria, las vincula con su dueño y guarda una foto JPEG opcional.

| Atributo | Tipo | Descripción |
|---|---|---|
| `id` | BIGINT UNSIGNED | Identificador de la mascota. |
| `owner_id` | BIGINT UNSIGNED | Usuario dueño de la mascota. |
| `name` | VARCHAR(100) | Nombre de la mascota. |
| `species` | VARCHAR(50) | Especie, por ejemplo perro o gato. |
| `breed` | VARCHAR(100) | Raza; puede ser nula. |
| `sex` | ENUM | Sexo: `male`, `female` o `unknown`. |
| `birth_date` | DATE | Fecha de nacimiento; puede ser nula. |
| `weight` | DECIMAL(6,2) | Peso en kilogramos; puede ser nulo. |
| `active` | BOOLEAN | Indica si la mascota se encuentra activa en el sistema. |
| `photo_data` | MEDIUMBLOB | JPEG binario de la foto; puede ser nulo. Máximo 1 MB. |
| `photo_mime` | VARCHAR(50) | Tipo de la foto; `image/jpeg`. |
| `photo_size` | INT UNSIGNED | Tamaño en bytes; 1–1.048.576. |
| `photo_sha256` | CHAR(64) | SHA-256 hexadecimal de la foto. |
| `photo_updated_at` | TIMESTAMP | Fecha UTC del último cambio de foto; puede ser nula. |
| `created_at` | TIMESTAMP | Fecha de creación del registro. |
| `updated_at` | TIMESTAMP | Fecha de la última modificación. |

**Relaciones:**
- Cada mascota pertenece a un usuario (`users`).
- Una mascota puede tener muchos turnos (`appointments`).
- Una mascota puede tener muchos tratamientos (`treatments`).

**Constraints:**
- `id` es la clave primaria.
- `owner_id` es una clave foránea que referencia `users.id`.
- `name` y `species` son obligatorios.
- `weight`, cuando se informa, debe ser mayor que cero.
- `birth_date`, cuando se informa, no puede ser posterior a la fecha actual.
- `active` es obligatorio y por defecto vale `TRUE`.
- La foto es opcional. Si existe, `photo_data`, `photo_mime`, `photo_size`, `photo_sha256` y `photo_updated_at` deben estar completos; si no existe, todos deben ser `NULL`.
- `photo_mime` debe ser `image/jpeg`.
- `photo_size` debe estar entre 1 y 1.048.576 bytes.
- `photo_sha256` debe tener 64 caracteres hexadecimales.

### 2.2.1. Foto de mascota

- La foto se guarda en la **misma fila** de `pets`, no en una tabla aparte.
- Se almacena como **JPEG binario** en `photo_data` (`MEDIUMBLOB`). No se guarda Base64.
- El cliente comprime antes de subir: máximo 800 px y 200 KB.
- El servidor acepta hasta 1 MB y valida tipo, magic bytes y dimensiones.
- `photo_sha256` se calcula sobre los bytes y se usa como `ETag` y cache busting.
- `photo_updated_at` se setea solo al subir o borrar la foto; no usa `ON UPDATE`.
- La API sirve la foto por `GET /api/pets/:id/photo`. Los listados **no** seleccionan `photo_data`.
- Firestore no almacena fotos de mascotas.
- La baja lógica de la mascota conserva la foto. Para quitarla, se usa `DELETE /api/pets/:id/photo`.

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

**Migración:** el bloque `ALTER TABLE pets` está comentado en `script.sql`. Se ejecuta una sola vez si la tabla ya existía sin las columnas `photo_*`. Si la base se crea desde cero, las columnas ya están en `CREATE TABLE pets`.

**Backup:** `mysqldump` incluye los BLOB. Hay que probar la restauración y calcular el crecimiento: una foto de 200 KB por mascota suma aproximadamente 200 MB cada 1.000 mascotas.

### 2.3. `appointments`

**Descripción:** almacena los turnos de atención veterinaria. Un turno corresponde a una mascota y a un veterinario, y puede estar asociado opcionalmente a un tratamiento. Los turnos vinculados a un tratamiento también permiten representar sus sesiones. Cada turno tiene una duración en minutos que permite representarlo como un bloque dentro de la agenda. El fin del turno se calcula como `appointment_time + duration_minutes`.

| Atributo | Tipo | Descripción |
|---|---|---|
| `id` | BIGINT UNSIGNED | Identificador del turno. |
| `pet_id` | BIGINT UNSIGNED | Mascota que será atendida. |
| `veterinarian_id` | BIGINT UNSIGNED | Usuario veterinario asignado. |
| `treatment_id` | BIGINT UNSIGNED | Tratamiento asociado; puede ser nulo. |
| `appointment_date` | DATE | Fecha del turno. |
| `appointment_time` | TIME | Hora de inicio del turno. |
| `duration_minutes` | SMALLINT UNSIGNED | Duración del turno en minutos. Por defecto 30; debe ser múltiplo de 30. |
| `reason` | VARCHAR(255) | Motivo de la consulta. |
| `status` | ENUM | Estado: `pending`, `confirmed`, `completed` o `cancelled`. |
| `amount` | DECIMAL(10,2) | Importe previsto o correspondiente al turno. |
| `notes` | TEXT | Observaciones; puede ser nulo. |
| `created_at` | TIMESTAMP | Fecha de creación del registro. |
| `updated_at` | TIMESTAMP | Fecha de la última modificación. |

**Relaciones:**
- Cada turno pertenece a una mascota (`pets`).
- Cada turno tiene asignado un veterinario (`users`).
- Un turno puede estar asociado a un tratamiento (`treatments`); la relación es opcional.
- Un turno puede tener uno o varios pagos (`payments`).

**Constraints:**
- `id` es la clave primaria.
- `pet_id` referencia `pets.id`.
- `veterinarian_id` referencia `users.id`.
- `treatment_id` referencia `treatments.id` y admite `NULL`.
- `appointment_date`, `appointment_time`, `duration_minutes`, `reason`, `status` y `amount` son obligatorios.
- `status` solo admite `pending`, `confirmed`, `completed` o `cancelled`.
- `amount` debe ser mayor o igual a cero.
- `duration_minutes` es obligatorio, por defecto vale `30`, debe ser múltiplo de 30 y estar entre 30 y 510.
- `appointment_time` debe estar entre 09:00 y 17:30, en bloques de 30 minutos, y el turno completo no puede terminar después de las 17:30.
- Se agregan índices para consultar la agenda por veterinario y fecha, y los turnos de una mascota.
- No se deben asignar dos turnos activos del mismo veterinario cuyos intervalos se superpongan. Ejemplo: un turno de 09:00 con 60 minutos ocupa 09:00–10:00; otro turno a las 09:30 no es válido.
- Los turnos cancelados no deben bloquear un horario.
- La validación de intervalos se realiza en el backend dentro de una transacción. El índice `(veterinarian_id, appointment_date, appointment_time)` no alcanza para detectar solapamientos parciales.
- `duration_minutes` permite renderizar el turno como un bloque en la agenda.

**ABM y borrado:**
- `PUT` reemplaza todo el turno y `PATCH` lo modifica parcialmente.
- `DELETE` elimina físicamente el turno y sus pagos en una transacción:
  1. `DELETE FROM payments WHERE appointment_id = ?`;
  2. `DELETE FROM appointments WHERE id = ?`.
- El orden respeta la FK de `payments` hacia `appointments`.
- Completar una sesión no actualiza automáticamente el estado del tratamiento.
- Las fechas y horas son hora local de la clínica (`CLINIC_TIMEZONE`, por defecto `America/Argentina/Buenos_Aires`); los timestamps son UTC.

### 2.3.1. Renderizado de la agenda

El fin del turno se calcula a partir de la hora de inicio y la duración:

```text
end_time = appointment_time + duration_minutes

Ejemplo:
  inicio   = 09:00
  duración = 60
  fin      = 10:00
```

La agenda web puede enviar `start` y `end` a FullCalendar. La agenda Android puede calcular la altura del bloque como:

```text
altura = (duration_minutes / 30) * altura_bloque_30_min
```

La API debe exponer el campo como `durationMinutes`, con valor por defecto 30, para que ambos clientes rendericen el turno de forma consistente.

### 2.4. `treatments`

**Descripción:** almacena los tratamientos indicados para una mascota y el veterinario responsable. La cantidad total de sesiones y el estado permiten hacer seguimiento del tratamiento. Las sesiones concretas se representan mediante turnos relacionados desde `appointments`.

| Atributo | Tipo | Descripción |
|---|---|---|
| `id` | BIGINT UNSIGNED | Identificador del tratamiento. |
| `pet_id` | BIGINT UNSIGNED | Mascota que recibe el tratamiento. |
| `veterinarian_id` | BIGINT UNSIGNED | Veterinario responsable. |
| `name` | VARCHAR(150) | Nombre o tipo de tratamiento. |
| `notes` | TEXT | Descripción u observaciones; puede ser nulo. |
| `total_sessions` | INT UNSIGNED | Cantidad total de sesiones previstas. |
| `start_date` | DATE | Fecha de inicio del tratamiento. |
| `status` | ENUM | Estado: `active`, `completed` o `cancelled`. |
| `created_at` | TIMESTAMP | Fecha de creación del registro. |
| `updated_at` | TIMESTAMP | Fecha de la última modificación. |

**Relaciones:**
- Cada tratamiento pertenece a una mascota (`pets`).
- Cada tratamiento tiene un veterinario responsable (`users`).
- Un tratamiento puede estar relacionado con muchos turnos (`appointments`).

**Constraints:**
- `id` es la clave primaria.
- `pet_id` referencia `pets.id`.
- `veterinarian_id` referencia `users.id`.
- `name`, `total_sessions`, `start_date` y `status` son obligatorios.
- `total_sessions` debe ser mayor que cero.
- `status` solo admite `active`, `completed` o `cancelled`.

**ABM y borrado:**
- El veterinario solo opera sus propios tratamientos.
- Recepción y admin operan todos.
- `DELETE` elimina en una transacción:
  1. los pagos de las sesiones del tratamiento;
  2. los turnos del tratamiento;
  3. el tratamiento.
- El orden respeta las FKs. No se puede borrar el tratamiento antes de sus turnos y pagos.
- Las sesiones se consultan desde `appointments`; no se crea una tabla `sessions`.
- El progreso se calcula con los turnos asociados.

### 2.5. `payments`

**Descripción:** almacena los pagos registrados por los turnos. Se conserva quién registró cada pago para contar con trazabilidad administrativa.

| Atributo | Tipo | Descripción |
|---|---|---|
| `id` | BIGINT UNSIGNED | Identificador del pago. |
| `appointment_id` | BIGINT UNSIGNED | Turno al que corresponde el pago. |
| `amount` | DECIMAL(10,2) | Importe abonado. |
| `method` | ENUM | Medio de pago: `cash`, `transfer` o `card`. |
| `payment_date` | DATETIME | Fecha y hora en que se registró el pago. |
| `registered_by_id` | BIGINT UNSIGNED | Usuario que registró el pago. |
| `created_at` | TIMESTAMP | Fecha de creación del registro. |
| `updated_at` | TIMESTAMP | Fecha de la última modificación. |

**Relaciones:**
- Cada pago corresponde a un turno (`appointments`).
- Cada pago fue registrado por un usuario (`users`).
- Un turno puede tener varios pagos, lo que permite representar pagos parciales si el negocio lo necesita.

**Constraints:**
- `id` es la clave primaria.
- `appointment_id` referencia `appointments.id`.
- `registered_by_id` referencia `users.id`.
- `amount` debe ser mayor que cero.
- `method` solo admite `cash`, `transfer` o `card`.
- `appointment_id`, `amount`, `method`, `payment_date` y `registered_by_id` son obligatorios.

### 2.6. Relaciones generales

| Relación | Cardinalidad | Descripción |
|---|---|---|
| `users` → `pets` | 1 a N | Un cliente puede tener varias mascotas. |
| `pets` → `appointments` | 1 a N | Una mascota puede tener varios turnos. |
| `users` → `appointments` | 1 a N | Un veterinario puede atender varios turnos. |
| `pets` → `treatments` | 1 a N | Una mascota puede tener varios tratamientos. |
| `users` → `treatments` | 1 a N | Un veterinario puede indicar varios tratamientos. |
| `treatments` → `appointments` | 1 a N | Un tratamiento puede incluir varios turnos/sesiones. |
| `appointments` → `payments` | 1 a N | Un turno puede tener uno o varios pagos. |
| `users` → `payments` | 1 a N | Un usuario puede registrar varios pagos. |
| `users` → `auth_tokens` | 1 a N | Un usuario web puede tener varias sesiones activas. |

### Consideraciones de integridad

- Las claves foráneas utilizarán `ON DELETE RESTRICT` para evitar borrar usuarios, mascotas, turnos o tratamientos que tengan información relacionada. La baja operativa se realizará mediante estados o campos de activación cuando corresponda.
- Excepción de tratamiento: el `DELETE` del ABM elimina primero los pagos, luego los turnos y por último el tratamiento, dentro de una transacción. Las FKs siguen en `RESTRICT` para impedir borrados accidentales fuera de ese flujo.
- Excepción de turno: el `DELETE` del ABM elimina primero los pagos del turno y luego el turno, dentro de una transacción. No modifica el tratamiento asociado.
- Los roles de los usuarios relacionados con turnos, tratamientos y pagos deben validarse también en el backend. Una clave foránea garantiza que el usuario exista, pero no garantiza que tenga el rol correcto.
- La regla de disponibilidad debe considerar la duración del turno: cada turno ocupa el intervalo `[appointment_time, appointment_time + duration_minutes)`. El backend debe bloquear los turnos del veterinario para la fecha dentro de una transacción y rechazar cualquier solapamiento. Los turnos cancelados no bloquean. El índice de agenda es una ayuda de consulta, no reemplaza esta validación.
- `duration_minutes` se agrega con valor por defecto 30 para no romper turnos históricos. La API debe exponerlo como `durationMinutes` y validarlo tanto en el alta como en la modificación. El fin del turno se calcula en el backend y en los clientes para renderizar la agenda.
- Los importes se almacenan con `DECIMAL`, evitando errores de precisión propios de los tipos de punto flotante.
- La foto de mascota se guarda en `pets` como BLOB. Las consultas de listado deben seleccionar columnas explícitas y nunca `photo_data`. La única consulta que lee el BLOB es la descarga de la foto.
- Los tokens web se guardan como hash SHA-256 en `auth_tokens`. No se guarda el JWT crudo.
- Los tokens mobile no se guardan en MySQL. Firebase administra su emisión, renovación y revocación.
- `auth_tokens` se limpia periódicamente: tokens vencidos o revocados con más de un día de antigüedad.
- El historial clínico se consulta combinando los turnos completados y los tratamientos de una mascota; no se almacena información duplicada en una tabla `history`.
