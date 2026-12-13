# PataSana — Sistema de gestión veterinaria

> API REST y base de datos para la gestión integral de una clínica veterinaria, consumida por una aplicación web React.

**Trabajo Integrador Final — Plataformas de Desarrollo**  
**Integrantes:** Marcos Di Filippo · Daniela Piñerua · Gianluca Vilca

---

## Repositorios

| Componente | Repositorio |
|---|---|
| Backend | [marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca](https://github.com/marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca) |
| Frontend | [marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca](https://github.com/marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca) |

---

## 1. Descripción general

**PataSana** centraliza la información y las operaciones de una clínica veterinaria: clientes, mascotas, turnos, tratamientos, historial clínico y pagos.

El sistema está compuesto por:

- Una **API REST** desarrollada con Node.js y Express.
- Una **base de datos MySQL** como fuente de verdad del dominio.
- Una **aplicación web React** que consume la API y adapta sus pantallas según el rol.

La autenticación es exclusivamente web. La API emite un JWT propio, lo envía en una cookie HttpOnly y protege las escrituras con CSRF. Las contraseñas se guardan con bcrypt y las sesiones se registran en MySQL.

---

## 2. Estado del proyecto

| Componente | Estado |
|---|---|
| API REST | Implementada |
| Autenticación web JWT + CSRF | Implementada |
| Base de datos y seed | Implementados en `script.sql` |
| Frontend React | Integrado con la API real |
| Tests del backend | 153 tests pasando con `node:test` |
| Documentación | `README.md`, `api.md`, `AUTH.md` y `database.md` |

El frontend no utiliza mocks ni `localStorage` para datos de negocio.

---

## 3. Stack tecnológico

| Componente | Tecnología |
|---|---|
| Runtime | Node.js |
| Framework HTTP | Express 5 |
| Base de datos | MySQL 8.0.16+ |
| Driver MySQL | `mysql2/promise` |
| Autenticación | JWT + cookies HttpOnly |
| Contraseñas | bcrypt |
| Validación | Zod |
| Seguridad HTTP | Helmet + CORS + CSRF |
| Tests | `node:test` + `assert` |

No se usa ORM: las consultas SQL son parametrizadas y se ejecutan con `mysql2`.

---

## 4. Puesta en marcha

### Requisitos

- Node.js 20.19+ o 22.12+.
- npm.
- MySQL 8.0.16+.
- MySQL Workbench o cliente equivalente.
- Git.

### Instalación

```bash
git clone https://github.com/marcosDiFilippo/backend_final_pd_difilippo_pinerua_vilca.git
cd backend_final_pd_difilippo_pinerua_vilca
npm ci
```

Crear `.env` a partir de `.env.example`:

```powershell
Copy-Item .env.example .env
```

Completar las credenciales de MySQL y el secreto JWT.

### Crear la base y cargar el seed

```bash
npm run db:setup
```

`npm run db:setup` ejecuta `script.sql`, que:

1. Elimina la base `patasana` si existe.
2. La vuelve a crear.
3. Crea las tablas, restricciones e índices.
4. Carga los usuarios, mascotas, tratamientos, turnos y pagos de demostración.

> Es una operación destructiva. No debe ejecutarse en producción.

El usuario configurado en `DB_USER` necesita permisos para crear y recrear la base. En un entorno local puede usarse un usuario administrador de MySQL.

### Levantar la API

```bash
npm run dev
```

La API queda disponible en `http://localhost:3000`.

Verificación:

```bash
curl http://localhost:3000/api/health
```

---

## 5. Variables de entorno

Archivo `.env.example`:

```env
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

- `JWT_ACCESS_TOKEN_SECRET` es obligatorio.
- `DB_USER` y `DB_NAME` son obligatorios.
- `CLINIC_TIMEZONE` se usa para calcular disponibilidad y validar fechas.
- `DEFAULT_CONSULTATION_AMOUNT` es el importe base de una consulta creada por un cliente.

---

## 6. Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia la API con recarga automática. |
| `npm start` | Inicia la API en modo normal. |
| `npm run db:setup` | Ejecuta `script.sql` y recrea la base con el seed. |
| `npm test` | Ejecuta los 153 tests con `node:test`. |

---

## 7. Usuarios de demostración

| Email | Contraseña | Rol |
|---|---|---|
| `admin@patasana.com` | `Admin1234` | `admin` |
| `cliente@patasana.com` | `123456` | `client` |
| `veterinario@patasana.com` | `123456` | `veterinarian` |
| `recepcion@patasana.com` | `123456` | `receptionist` |

> Son credenciales de demostración. Cambiarlas en un entorno real.

---

## 8. Roles

| Rol | Descripción |
|---|---|
| `client` | Cliente y dueño de mascotas. |
| `veterinarian` | Profesional de la clínica. |
| `receptionist` | Personal administrativo y de agenda. |
| `admin` | Administrador del sistema. |

El rol y el estado del usuario se leen siempre desde MySQL. La API no confía en un rol enviado por el cliente.

---

## 9. Funcionalidades

### Cliente

- Registro, login y perfil propio.
- Gestión de sus mascotas.
- Solicitud y cancelación de turnos.
- Consulta de tratamientos, historial y pagos.

### Veterinario

- Agenda y turnos propios.
- Confirmación y atención de turnos con notas.
- Creación, edición y seguimiento de tratamientos.
- Sesiones representadas por turnos.
- Consulta de mascotas e historial.

### Recepción

- Agenda general de todos los veterinarios.
- Creación, reprogramación, edición y eliminación de turnos.
- Consulta de clientes y mascotas.
- Registro, edición y eliminación de pagos.
- Confirmación y atención de turnos.

### Administrador

- Gestión de usuarios, roles y estados.
- Supervisión de turnos, tratamientos, historial y pagos.
- Reportes y balance general.

---

## 10. Arquitectura

```text
backend/
├── script.sql
├── README.md
├── api.md
├── AUTH.md
├── database.md
├── .env.example
├── package.json
├── scripts/
│   └── db-setup.js
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── domain/rules/
│   ├── validators/
│   ├── middlewares/
│   └── utils/
└── tests/
    ├── integration/
    └── unit/
```

### Capas

| Capa | Responsabilidad |
|---|---|
| `routes/` | Declara endpoints, middlewares y controllers. |
| `controllers/` | Traduce HTTP a llamadas de servicio y arma respuestas. |
| `services/` | Reglas de negocio, autorización por ownership y transacciones. |
| `repositories/` | SQL parametrizado y mapeo de filas a DTO. |
| `domain/rules/` | Reglas puras de agenda, disponibilidad y tratamientos. |
| `validators/` | Validación sintáctica con Zod. |
| `middlewares/` | Autenticación, roles, CSRF, validación y errores. |

La regla de dependencia principal es:

```text
routes → controllers → services → repositories
```

Los servicios pueden usar `domain/rules`; los repositorios no se llaman entre sí.

---

## 11. Modelo de dominio

Tablas principales:

| Tabla | Descripción |
|---|---|
| `users` | Usuarios, contraseña web, rol y estado. |
| `auth_tokens` | Sesiones web con hash del JWT y revocación. |
| `pets` | Mascotas y su dueño. |
| `appointments` | Turnos, agenda y sesiones de tratamiento. |
| `treatments` | Tratamientos indicados. |
| `payments` | Pagos asociados a turnos. |

El historial clínico no tiene una tabla propia: se deriva de los turnos completados y los tratamientos de cada mascota.

Los detalles de columnas, relaciones, CHECKs e índices están en `database.md`.

---

## 12. Reglas de negocio destacadas

- Los turnos se agendan en bloques de 30 minutos.
- La agenda abre a las 09:00 y cierra a las 17:30.
- Un turno debe terminar antes o a las 17:30.
- La duración debe ser múltiplo de 30, entre 30 y 510 minutos.
- Un veterinario no puede tener dos turnos superpuestos.
- Los turnos cancelados no bloquean horarios.
- Un cliente solo puede cancelar sus propios turnos antes del inicio.
- Un cliente no puede modificar el importe, el estado ni las notas de un turno.
- Completar un turno exige notas.
- Un turno puede tener varios pagos parciales.
- Los pagos no pueden superar el importe del turno.
- El veterinario solo opera sus propios turnos y tratamientos.
- Recepción y administración pueden operar sobre turnos y tratamientos de cualquier veterinario.
- Un tratamiento puede tener varias sesiones representadas por turnos.

---

## 13. API REST

La API se expone bajo `/api` y usa un envelope uniforme:

```json
{
  "success": true,
  "data": {}
}
```

Los listados agregan `meta` con paginación.

### Endpoints principales

| Método | Endpoint | Descripción |
|---|---|---|
| `POST` | `/api/auth/register` | Registro de clientes |
| `POST` | `/api/auth/login` | Login y creación de cookies |
| `POST` | `/api/auth/logout` | Logout y revocación |
| `GET` | `/api/auth/me` | Perfil de la sesión |
| `PATCH` | `/api/auth/me` | Actualizar perfil |
| `PATCH` | `/api/auth/me/password` | Cambiar contraseña |
| `GET` | `/api/users` | Listar usuarios según rol |
| `POST` | `/api/users` | Crear usuario (admin) |
| `PATCH` | `/api/users/:id` | Actualizar usuario (admin) |
| `GET` | `/api/veterinarians` | Listar veterinarios |
| `GET` | `/api/veterinarians/:id/availability` | Consultar disponibilidad |
| `GET/POST` | `/api/pets` | Listar o crear mascotas |
| `GET/PUT/DELETE` | `/api/pets/:id` | Consultar, actualizar o dar de baja |
| `GET/POST` | `/api/appointments` | Listar o crear turnos |
| `GET/PUT/PATCH/DELETE` | `/api/appointments/:id` | Consultar o gestionar un turno |
| `GET/POST` | `/api/treatments` | Listar o crear tratamientos |
| `GET/PUT/DELETE` | `/api/treatments/:id` | Consultar o gestionar un tratamiento |
| `GET/POST` | `/api/payments` | Listar o registrar pagos |
| `GET/PATCH/DELETE` | `/api/payments/:id` | Consultar, editar o eliminar un pago |
| `GET` | `/api/reports/summary` | Reporte y balance (admin) |
| `GET` | `/api/health` | Estado de la API y MySQL |

La especificación completa está en `api.md`.

---

## 14. Seguridad y sesión

- JWT firmado con `HS256`.
- Cookie `access_token` HttpOnly, `Path=/api`.
- Cookie `csrf_token` legible por el frontend.
- Header `X-CSRF-Token` obligatorio en escrituras web.
- Hash SHA-256 del JWT en `auth_tokens`; no se guarda el token crudo.
- Expiración del access token: 15 minutos por defecto.
- Sin refresh token.
- El rol y el estado se consultan en MySQL en cada request autenticada.
- Ownership de mascotas, turnos, tratamientos y pagos.
- Contraseñas con bcrypt.
- Helmet, CORS con allowlist y límite de body.

### Sesión expirada en el frontend

El frontend detecta los errores de sesión y redirige silenciosamente a `/`:

- `401 UNAUTHORIZED`
- `401 INVALID_TOKEN`
- `401 TOKEN_REVOKED_OR_EXPIRED`
- `403 ACCOUNT_DISABLED`

No muestra mensajes técnicos de autenticación en la UI. Los errores de credenciales incorrectas y de contraseña actual incorrecta sí se muestran en sus formularios.

La implementación completa está en `AUTH.md`.

---

## 15. Testing

```bash
npm test
```

Estado actual: **153 tests pasando**.

Los tests usan `node:test` y `assert`:

- **Unitarios:** reglas de agenda, disponibilidad, tratamientos, tokens y validadores Zod.
- **Integración HTTP:** `app.listen(0)` y `fetch` para verificar contratos de autenticación y respuestas `401` en endpoints protegidos.

No hay herramienta de cobertura ni una base de datos de test dedicada para toda la suite.

---

## 16. Base de datos

El script canónico es `script.sql`.

- Crea la base `patasana`.
- Crea las seis tablas.
- Define FKs, CHECKs e índices.
- Carga el seed de demostración.
- No hay migraciones: el setup es destructivo y completo.

Detalle completo en `database.md`.

---

## 17. Fuera de alcance

- Teleconsulta o videollamadas.
- Recetas electrónicas con firma digital.
- Integración con laboratorios o contabilidad.
- Pasarelas de pago online.
- Comercio electrónico.
- Geolocalización de mascotas.
- Multi-sucursal.
- Notificaciones push.

---

## 18. Limitaciones conocidas

- No hay job automático de limpieza de `auth_tokens`.
- La UI de administración bloquea desactivar al último admin o a uno mismo, pero el backend no replica esa validación.
- No hay refresh token; la sesión expira a los 15 minutos.
- El frontend no tiene suite automatizada de tests.
- La suite del backend no cubre todos los flujos CRUD contra MySQL real.

---

## 19. Documentación relacionada

| Documento | Contenido |
|---|---|
| `api.md` | Contrato de la API, endpoints, permisos y errores. |
| `AUTH.md` | Autenticación web, JWT, cookies y CSRF. |
| `database.md` | Esquema relacional, restricciones y seed. |
| `script.sql` | Setup completo de la base. |
| Frontend | [README del frontend](https://github.com/marcosDiFilippo/frontend_final_pd_difilippo_pinerua_vilca) |

Si cambia el esquema, actualizar `database.md` y `script.sql`. Si cambia el contrato, actualizar `api.md` y el frontend.

---

**PataSana — Trabajo Integrador Final · Instituto Da Vinci**
