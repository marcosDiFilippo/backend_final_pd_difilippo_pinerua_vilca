# PataSana — Autenticación web con JWT y mobile con Firebase

**Estado:** implementación inicial en curso.  
**Alcance:** backend Express, MySQL y Firebase Admin.  
**Decisión:** la web usa JWT propio de Express; Android usa Firebase Authentication.

---

## 1. Modelo general

PataSana tiene dos emisores de token:

| Cliente | Login | Token |
|---|---|---|
| Web React | `POST /api/auth/login` | JWT de Express |
| Android | Firebase Authentication en Java | Firebase ID Token |

La API acepta los dos tokens:

- Web: cookie `access_token` HttpOnly.
- Mobile: cabecera `Authorization: Bearer <firebase-id-token>`.

El rol y el estado siempre se leen desde MySQL.

---

## 2. Usuarios

La tabla `users` tiene:

- `firebase_uid` nullable.
- `password_hash` nullable.
- `email_verified`.
- CHECK: al menos uno de `password_hash` o `firebase_uid` debe existir.

Casos:

- Usuario web: `password_hash`; `firebase_uid` nulo.
- Usuario mobile: `firebase_uid`; `password_hash` nulo.
- Usuario vinculado: ambos.

El email es único.

---

## 3. Tokens web

Tabla `auth_tokens`:

- `user_id`
- `jti`
- `token_hash` SHA-256
- `token_type`
- `expires_at`
- `revoked_at`
- `created_at`
- `last_used_at`
- `user_agent`
- `ip`

Reglas:

- Se guarda el hash, no el JWT crudo.
- El access token dura 15 minutos.
- No hay refresh token.
- Logout setea `revoked_at`.
- Cambio de contraseña revoca las otras sesiones.
- Un job de limpieza borra tokens vencidos o revocados con más de un día.
- Los tokens mobile no se guardan en MySQL.

---

## 4. Cookie y CSRF

Cookie de acceso:

```text
access_token=<jwt>
HttpOnly
SameSite=Lax
Path=/api
Max-Age=900
Secure en produccion
```

Cookie CSRF:

```text
csrf_token=<random>
SameSite=Lax
Path=/
Max-Age=900
No HttpOnly
```

Las escrituras web exigen `X-CSRF-Token`.
El servidor compara el header con la cookie.
Mobile no usa CSRF porque usa Bearer.

CORS:

- `origin: http://localhost:5173`
- `credentials: true`
- headers: `Authorization`, `Content-Type`, `X-CSRF-Token`, `X-Request-Id`

---

## 5. Endpoints implementados

| Método | Endpoint | Acceso |
|---|---|---|
| `POST` | `/api/auth/register` | Público; crea usuario web `client` |
| `POST` | `/api/auth/login` | Público; setea cookies |
| `POST` | `/api/auth/logout` | Web + CSRF |
| `GET` | `/api/auth/me` | Web o mobile |
| `PATCH` | `/api/auth/me` | Web + CSRF o mobile |
| `PATCH` | `/api/auth/me/password` | Web + CSRF |
| `POST` | `/api/auth/register-profile` | Firebase mobile |
| `GET` | `/api/users` | Admin web |
| `PATCH` | `/api/users/:id` | Admin web + CSRF |
| `PATCH` | `/api/users/:id/email-verified` | Admin web + CSRF |
| `GET` | `/api/health` | Público |

No existe refresh token.
No existe recuperación pública de contraseña.
El cambio de contraseña se hace desde el perfil con la contraseña actual y la nueva dos veces.

---

## 6. Middlewares

| Middleware | Función |
|---|---|
| `authenticateWeb` | Cookie, JWT, hash en DB, usuario y rol desde MySQL |
| `authenticateMobile` | Firebase ID Token, usuario por `firebase_uid` |
| `authenticateAny` | Header Bearer → mobile; cookie → web |
| `authenticateFirebaseOnly` | Verifica Firebase sin exigir perfil |
| `requireRole` | Autoriza con rol desde MySQL |
| `requireCsrf` | Valida CSRF en escrituras web |

---

## 7. Flujo web

1. `POST /api/auth/register`.
2. `POST /api/auth/login`.
3. El servidor verifica bcrypt.
4. El servidor genera `jti` y firma el JWT.
5. El servidor guarda el hash en `auth_tokens`.
6. El servidor setea `access_token` y `csrf_token`.
7. El cliente llama `GET /api/auth/me` con `credentials: 'include'`.
8. Las escrituras envían `X-CSRF-Token`.
9. `POST /api/auth/logout` revoca el token y limpia cookies.

JWT:

```json
{
  "sub": "15",
  "email": "juan@example.com",
  "role": "client",
  "token_type": "web",
  "iss": "patasana-web",
  "aud": "patasana-api",
  "jti": "uuid",
  "iat": 1760000000,
  "exp": 1760000900
}
```

No se incluye `password_hash`.

---

## 8. Flujo mobile

1. Android hace login o registro con Firebase Authentication.
2. Android obtiene el Firebase ID Token.
3. Android envía `Authorization: Bearer <token>`.
4. La API verifica con Firebase Admin.
5. La API busca `users.firebase_uid`.
6. Si no existe, `404 PROFILE_NOT_FOUND`.
7. Android llama `POST /api/auth/register-profile`.
8. La API crea el perfil o vincula la cuenta.

Firestore queda solo para preferencias y notificaciones.
No se usa Firestore para usuarios, mascotas, turnos, tratamientos ni pagos.

---

## 9. Vinculación web/mobile

1. El usuario web se registra.
2. El admin marca `email_verified = TRUE` con `PATCH /api/users/:id/email-verified`.
3. El usuario mobile verifica su email en Firebase.
4. `POST /api/auth/register-profile` recibe `email` y `email_verified`.
5. Si el email existe en web y ambos están verificados, se vincula `firebase_uid`.
6. Si falta una verificación, `409 EMAIL_LINK_REQUIRES_VERIFICATION`.

Limitaciones:

- Un usuario mobile-only no tiene contraseña web.
- Un usuario web que olvida su contraseña no tiene recuperación pública.
- El admin no asigna contraseñas en esta versión.

---

## 10. Variables de entorno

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
CORS_ORIGIN=http://localhost:5173

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
# GOOGLE_APPLICATION_CREDENTIALS=
```

---

## 11. Puesta en marcha

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run db:setup
npm run dev
```

`db:setup` necesita un usuario MySQL con permisos de creación.

### 11.1. Administrador inicial

`script.sql` crea un administrador de demostración:

- Email: `admin@patasana.com`
- Contraseña: `Admin1234`
- Rol: `admin`
- Email verificado: `TRUE`

Cambiar la contraseña en un entorno real. El admin se crea directamente
desde `script.sql`.

---

## 12. Pruebas mínimas

- Registro web correcto.
- Login web correcto setea cookies.
- Login incorrecto devuelve `401`.
- `GET /auth/me` con cookie.
- `GET /auth/me` con Firebase ID Token.
- Logout revoca y limpia cookies.
- Token revocado devuelve `401`.
- Token expirado devuelve `401`.
- CSRF faltante devuelve `403`.
- Cambio de contraseña exige la actual.
- El token se guarda hasheado.
- El rol se lee de MySQL.
- Admin verifica email.
- Mobile crea perfil.
- Mobile vincula solo con email verificado.
- Firestore no contiene datos de dominio.

---

## 13. Archivos

```text
src/app.js
src/server.js
src/config/env.js
src/config/db.js
src/config/firebase.js
src/middlewares/auth.js
src/middlewares/csrf.js
src/middlewares/validate.js
src/middlewares/error-handler.js
src/middlewares/not-found.js
src/middlewares/request-id.js
src/repositories/users.repository.js
src/repositories/auth-tokens.repository.js
src/services/auth.service.js
src/services/users.service.js
src/controllers/auth.controller.js
src/controllers/users.controller.js
src/routes/auth.routes.js
src/routes/users.routes.js
src/routes/health.routes.js
src/validators/auth.validators.js
src/validators/users.validators.js
scripts/db-setup.js
```
