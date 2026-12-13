# PataSana - Autenticación web con JWT

**Alcance:** backend Express, MySQL y frontend React.  
**Última actualización:** 13/12/2026

La aplicación es exclusivamente web. La identidad se administra con JWT propio, contraseña bcrypt, cookie HttpOnly y protección CSRF.

---

## 1. Modelo general

- La API emite un JWT propio al iniciar sesión.
- El JWT viaja en una cookie `HttpOnly`.
- El navegador envía la cookie automáticamente en cada request a `/api`.
- Las escrituras web requieren el header `X-CSRF-Token`.
- El rol y el estado del usuario se leen siempre desde MySQL.
- Las contraseñas se guardan con bcrypt.
- Los tokens se guardan hasheados en `auth_tokens`.

---

## 2. Usuarios

La tabla `users` contiene:

| Columna | Uso |
|---|---|
| `id` | PK |
| `password_hash` | Hash bcrypt de la contraseña web |
| `first_name` | Nombre |
| `last_name` | Apellido |
| `email` | Email único |
| `phone` | Teléfono opcional |
| `role` | `client`, `veterinarian`, `receptionist`, `admin` |
| `active` | Si es `false`, no puede autenticarse |
| `created_at` / `updated_at` | Auditoría |

Todos los usuarios se autentican mediante la web.

---

## 3. Tokens web

### 3.1. JWT

Claims:

```json
{
  "sub": "1",
  "email": "admin@patasana.com",
  "role": "admin",
  "token_type": "web",
  "jti": "uuid",
  "iat": 1760000000,
  "exp": 1760000900,
  "iss": "patasana-web",
  "aud": "patasana-api"
}
```

- Algoritmo: `HS256`.
- Secreto: `JWT_ACCESS_TOKEN_SECRET`.
- Emisor: `JWT_ISSUER`.
- Audiencia: `JWT_AUDIENCE`.
- Duración: `JWT_ACCESS_TTL_SECONDS`, por defecto 900 segundos.
- `jti`: identificador único del token.

### 3.2. Persistencia

La tabla `auth_tokens` guarda:

| Columna | Uso |
|---|---|
| `user_id` | Usuario dueño de la sesión |
| `jti` | Identificador del JWT |
| `token_hash` | SHA-256 del JWT |
| `token_type` | `access` |
| `expires_at` | Vencimiento |
| `revoked_at` | Revocación |
| `created_at` | Alta |
| `last_used_at` | Último uso |
| `user_agent` | Navegador/cliente |
| `ip` | IP de origen |

El JWT crudo no se guarda en MySQL.

---

## 4. Cookie y CSRF

### 4.1. Cookie de acceso

```http
Set-Cookie: access_token=<JWT>; Path=/api; HttpOnly; SameSite=Lax; Max-Age=900
```

Opciones:

- `httpOnly: true`.
- `secure`: según `COOKIE_SECURE`.
- `sameSite`: según `COOKIE_SAME_SITE`.
- `path: /api`.
- `maxAge`: duración del access token.

### 4.2. Cookie CSRF

```http
Set-Cookie: csrf_token=<token>; Path=/; SameSite=Lax
```

No es `HttpOnly`, porque el frontend necesita leerla para mandar el header:

```http
X-CSRF-Token: <token>
```

El middleware compara la cookie `csrf_token` con el header en cada escritura web.

---

## 5. Endpoints implementados

| Método | Endpoint | Acceso |
|---|---|---|
| `POST` | `/api/auth/register` | Público; crea usuario web `client` |
| `POST` | `/api/auth/login` | Público; setea cookies |
| `POST` | `/api/auth/logout` | Web + CSRF |
| `GET` | `/api/auth/me` | Web |
| `PATCH` | `/api/auth/me` | Web + CSRF |
| `PATCH` | `/api/auth/me/password` | Web + CSRF |
| `GET` | `/api/users` | Admin: todos. Recepción/veterinario: solo clientes con campos acotados |
| `POST` | `/api/users` | Admin + CSRF |
| `PATCH` | `/api/users/:id` | Admin + CSRF |
| `GET` | `/api/health` | Público |

No existe refresh token.

No existe recuperación pública de contraseña.

El cambio de contraseña propio se hace desde el perfil con la contraseña actual.

---

## 6. Middlewares

| Middleware | Función |
|---|---|
| `authenticateWeb` | Lee cookie, verifica JWT, busca token en `auth_tokens`, carga usuario y rol desde MySQL |
| `requireRole` | Autoriza por rol |
| `requireAdmin` | Atajo para `requireRole('admin')` |
| `requireCsrf` | Valida `csrf_token` contra `X-CSRF-Token` en escrituras |
| `validate` | Valida body, params o query con Zod |

---

## 7. Flujo web

### 7.1. Registro

1. El usuario envía nombre, apellido, email, contraseña y teléfono.
2. La API valida los datos.
3. La API hashea la contraseña con bcrypt.
4. La API crea el usuario con rol `client` y `active=true`.
5. El usuario inicia sesión con `POST /api/auth/login`.

### 7.2. Login

1. El usuario envía email y contraseña.
2. La API busca el usuario por email.
3. Compara la contraseña con `password_hash`.
4. Verifica que `active=true`.
5. Genera `jti` y firma el JWT.
6. Guarda `sha256(token)` en `auth_tokens`.
7. Setea `access_token` y `csrf_token`.
8. Devuelve el usuario y `csrfToken`.

### 7.3. Request autenticada

1. El navegador envía la cookie `access_token`.
2. `authenticateWeb` verifica firma, emisor, audiencia y expiración.
3. Verifica `token_type === 'web'`, `jti` y `sub`.
4. Busca el token por `jti` en `auth_tokens`.
5. Compara `token_hash` con `sha256(token)`.
6. Carga el usuario desde MySQL y verifica `active`.
7. Adjunta `req.user`.

### 7.4. Logout

1. El frontend envía `POST /api/auth/logout` con `X-CSRF-Token`.
2. La API revoca el token en `auth_tokens`.
3. La API limpia las cookies.
4. Responde `204`.

### 7.5. Cambio de contraseña

1. El usuario envía contraseña actual, nueva y confirmación.
2. La API valida la contraseña actual.
3. Hashea la nueva con bcrypt.
4. Actualiza `password_hash`.
5. Revoca las demás sesiones del usuario.

### 7.6. Sesión expirada en el frontend

El cliente Axios detecta los errores de sesión y evita mostrarlos en la interfaz:

- `401 UNAUTHORIZED`
- `401 INVALID_TOKEN`
- `401 TOKEN_REVOKED_OR_EXPIRED`
- `403 ACCOUNT_DISABLED` en una request protegida

Ante cualquiera de ellos:

1. Ejecuta `window.location.replace('/')`.
2. No resuelve ni rechaza la promesa de la request, para que ningún `catch` local pinte el mensaje.
3. El usuario vuelve al inicio y la aplicación se reinicia sin sesión.

Los errores de credenciales incorrectas (`INVALID_CREDENTIALS`), contraseña actual incorrecta (`INVALID_CURRENT_PASSWORD`) y validaciones de registro sí se muestran en sus formularios.

La comprobación inicial `GET /auth/me` queda excluida de esta redirección para no provocar un loop en `/` o `/login`.

---

## 8. Administración de usuarios

### 8.1. Alcance de lectura

| Rol | Usuarios que puede listar | Campos |
|---|---|---|
| `admin` | Todos | Perfil completo |
| `receptionist` | Solo clientes | Datos de contacto y estado |
| `veterinarian` | Solo clientes | Nombre, rol y estado |

El cliente no puede listar usuarios.

### 8.2. Operaciones administrativas

Solo el admin puede:

- Crear usuarios.
- Cambiar nombre, apellido, teléfono, rol o estado.
- Activar o desactivar usuarios.

Reglas:

- No se puede cambiar el rol propio.
- Al desactivar un usuario se revocan sus sesiones.
- Las contraseñas nunca se devuelven.
- La UI de administración bloquea desactivar al último admin activo o a uno mismo, pero el backend **no replica actualmente la validación del último admin**. Es una deuda técnica conocida.

---

## 9. Variables de entorno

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

No se requieren credenciales de servicios externos.

---

## 10. Puesta en marcha

```powershell
cd backend
npm ci
npm run db:setup
npm run dev
```

`npm run db:setup` ejecuta `script.sql`, que elimina y recrea la base `patasana` antes de cargar el esquema y el seed. No hay migraciones.

El usuario configurado en `DB_USER` para ejecutar el setup necesita permisos para crear y recrear la base. El usuario de runtime de la API puede ser distinto y tener permisos mínimos sobre `patasana.*`.

### 10.1. Administrador inicial

`script.sql` crea un administrador de demostración y, al final, carga los datos demo:

- Email: `admin@patasana.com`
- Contraseña: `Admin1234`
- Rol: `admin`
- Usuarios demo: `cliente@patasana.com`, `veterinario@patasana.com` y `recepcion@patasana.com`, todos con contraseña `123456`.

Cambiar las contraseñas en un entorno real.

---

## 11. Pruebas mínimas

- Registro web correcto.
- Login web correcto setea cookies.
- Login incorrecto devuelve `401`.
- `GET /auth/me` con cookie.
- Logout revoca y limpia cookies.
- Token revocado devuelve `401`.
- Token expirado devuelve `401`.
- CSRF faltante devuelve `403`.
- Cambio de contraseña exige la actual.
- El token se guarda hasheado.
- El rol se lee de MySQL.
- Admin lista, crea y actualiza usuarios.
- Desactivar un usuario revoca sus tokens.
- La UI bloquea desactivar al último admin, pero el backend no lo valida.
- La suite completa del backend tiene 153 tests y se ejecuta con `npm test`.

---

## 12. Archivos

| Archivo | Función |
|---|---|
| `src/controllers/auth.controller.js` | Registro, login, logout, perfil y contraseña |
| `src/services/auth.service.js` | Reglas de autenticación |
| `src/services/users.service.js` | Administración de usuarios |
| `src/repositories/auth-tokens.repository.js` | Persistencia de tokens |
| `src/repositories/users.repository.js` | Persistencia de usuarios |
| `src/middlewares/auth.js` | `authenticateWeb`, roles |
| `src/middlewares/csrf.js` | Cookies y validación CSRF |
| `src/validators/auth.validators.js` | Validaciones de auth |
| `src/routes/auth.routes.js` | Rutas de autenticación |
| `src/routes/users.routes.js` | Rutas de administración de usuarios |
