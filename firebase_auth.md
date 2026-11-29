# PataSana --- Autenticación con Firebase Authentication y JWT

## 1. Tipo de autenticación que vamos a usar: JWT

PataSana utilizará autenticación basada en **JSON Web Tokens (JWT)**,
utilizando **Firebase Authentication** como proveedor de identidad.

Cuando una persona inicia sesión correctamente, Firebase Authentication
emite un **Firebase ID Token**. Este token tiene formato JWT y será el
token de acceso (*access token*) que los clientes utilizarán para
consumir nuestra API REST desarrollada con Express.

Los dos clientes de PataSana ---la aplicación web en React y la
aplicación móvil nativa Android en Java--- utilizarán el mismo
mecanismo:

1.  El usuario inicia sesión mediante Firebase Authentication.
2.  Firebase devuelve una sesión autenticada y permite obtener un
    Firebase ID Token.
3.  El cliente envía ese token a Express en la cabecera
    `Authorization: Bearer <token>`.
4.  Express verifica el token mediante Firebase Admin SDK.
5.  Express identifica al usuario mediante el `uid` incluido en el token
    y consulta sus datos y permisos en MySQL.
6.  Si el token es válido y el usuario está habilitado, la API procesa
    la petición según los permisos correspondientes.

### Decisión sobre los tokens

En esta etapa utilizaremos directamente el **Firebase ID Token como
access token de la API**. No generaremos un segundo JWT propio de
PataSana ni almacenaremos copias de los tokens en MySQL.

Esto permite estandarizar la autenticación entre React y Android,
cumplir el requisito de utilizar access tokens y evitar mantener dos
tipos de tokens para acceder a la misma API.

El ID Token tiene una duración limitada (habitualmente alrededor de una
hora). Los SDK de Firebase administran la renovación mediante el refresh
token de la sesión. Los clientes deben obtener un ID Token vigente y
enviarlo a la API.

> Importante: un JWT está firmado, no cifrado. Su contenido puede
> decodificarse, por lo que no se deben incluir contraseñas ni
> información sensible en sus claims. La firma permite detectar
> modificaciones, pero no impide que alguien use un token auténtico que
> haya robado.

## 2. Qué vamos a almacenar en Firebase Authentication

Firebase Authentication será responsable exclusivamente de la
**identidad y las credenciales de acceso** de cada cuenta.

Almacenará y administrará:

-   El identificador único de Firebase (`uid`).
-   El correo electrónico asociado a la cuenta.
-   La contraseña, administrada de forma segura por Firebase. Nuestra
    aplicación no podrá consultar ni recuperar la contraseña en texto
    plano.
-   El estado de verificación del correo electrónico.
-   El nombre visible, si se proporciona.
-   La URL de la foto de perfil, si se proporciona.
-   El número de teléfono, si se proporciona y se utiliza.
-   Los proveedores de autenticación asociados a la cuenta.
-   Los metadatos de creación de la cuenta y último inicio de sesión.
-   El estado de habilitación o deshabilitación de la cuenta.

Firebase Authentication **no será nuestra base de datos de dominio**.
Los datos propios de la veterinaria ---mascotas, turnos, tratamientos,
pagos, historial clínico, roles y relaciones entre entidades--- se
almacenarán en MySQL.

La tabla `users` de MySQL conservará el registro de cada usuario de
PataSana y tendrá un campo `firebase_uid` único para vincularlo con su
identidad de Firebase.

## 3. Significado de los campos de los usuarios de Firebase

Firebase Authentication ofrece una estructura de usuario predefinida. No
es una tabla relacional que podamos modificar libremente ni permite
agregar columnas arbitrarias.

Los principales campos disponibles en el objeto `User` son:

  ---------------------------------------------------------------------------
  Campo                       Significado             Uso en PataSana
  --------------------------- ----------------------- -----------------------
  `uid`                       Identificador único     Vincular la identidad
                              asignado por Firebase a de Firebase con
                              la cuenta.              `users.firebase_uid` en
                                                      MySQL.

  `email`                     Correo electrónico      Identificación de
                              asociado a la cuenta.   acceso y contacto.
                                                      También se conservará
                                                      en MySQL para el
                                                      dominio de la
                                                      aplicación.

  `emailVerified`             Indica si el usuario    Permite aplicar
                              verificó su dirección   políticas de
                              de correo.              verificación antes de
                                                      habilitar determinadas
                                                      operaciones.

  `displayName`               Nombre para mostrar del Dato opcional de
                              usuario.                presentación; el nombre
                                                      y apellido oficiales de
                                                      PataSana se
                                                      administrarán en MySQL.

  `photoURL`                  URL de la foto de       Dato opcional. No será
                              perfil.                 necesario para el
                                                      funcionamiento inicial.

  `phoneNumber`               Número telefónico       Dato opcional; el
                              asociado a la cuenta,   teléfono de contacto
                              si se utiliza un        del usuario se
                              proveedor compatible.   administrará en MySQL.

  `providerData`              Información de los      Permite conocer si la
                              proveedores de          cuenta utiliza
                              autenticación           email/contraseña u otro
                              vinculados a la cuenta. proveedor habilitado.

  `metadata.creationTime`     Fecha y hora de         Metadato administrado
                              creación de la cuenta.  por Firebase.

  `metadata.lastSignInTime`   Fecha y hora del último Metadato útil para
                              inicio de sesión.       auditoría o
                                                      administración.

  `disabled`                  Estado de habilitación  Permite bloquear el
                              de la cuenta,           acceso a nivel de
                              consultable y           autenticación cuando
                              administrable desde     corresponda.
                              Firebase Admin SDK.     
  ---------------------------------------------------------------------------

### Datos que no vamos a guardar como campos personalizados de Firebase Authentication

No almacenaremos en Firebase Authentication:

-   Rol de PataSana (`admin`, `veterinarian`, `receptionist`, `client`).
-   Mascotas asociadas al usuario.
-   Turnos, tratamientos o pagos.
-   Datos clínicos.
-   Relaciones entre usuarios y mascotas.

El **rol y los permisos de PataSana tendrán como fuente de verdad
MySQL**. El backend consultará el rol en MySQL y no confiará en un rol
enviado por el frontend.

Firebase permite agregar *Custom Claims* (atributos personalizados
dentro del token), pero no los utilizaremos inicialmente para almacenar
el rol, porque queremos mantener los permisos del negocio centralizados
en MySQL.

### 3.1. Fotos de mascotas

Firebase Authentication no almacena fotos de mascotas. Tampoco se
guardan en Firestore.

La foto se guarda en MySQL, en la tabla `pets`, en las columnas
`photo_data`, `photo_mime`, `photo_size`, `photo_sha256` y
`photo_updated_at`.

La API la expone por `GET /api/pets/:id/photo`. El acceso se autoriza con
el Firebase ID Token y las reglas de ownership de la mascota. Firestore
solo se usa para preferencias y notificaciones.

## 4. Qué sucede cuando un usuario se registra en PataSana

El registro debe crear la identidad en Firebase Authentication y,
además, el registro de dominio correspondiente en MySQL. Ambas
operaciones forman parte del alta lógica de una cuenta, aunque se
ejecutan en servicios diferentes.

### 4.1. Registro desde el cliente

El usuario completa el formulario de registro con los datos requeridos
por PataSana, por ejemplo:

-   Nombre.
-   Apellido.
-   Email.
-   Contraseña.
-   Teléfono, si corresponde.

El cliente utiliza el SDK de Firebase Authentication para crear la
cuenta con email y contraseña:

``` javascript
import { createUserWithEmailAndPassword } from "firebase/auth";

const credential = await createUserWithEmailAndPassword(
  auth,
  email,
  password
);
```

Firebase valida las credenciales y crea la cuenta. Si el registro es
correcto, devuelve un objeto `UserCredential`, cuyo objeto `user`
contiene el `uid` asignado por Firebase.

El cliente obtiene el ID Token:

``` javascript
const idToken = await credential.user.getIdToken();
```

### 4.2. Alta del usuario en MySQL

El cliente envía el ID Token y los datos de perfil necesarios a un
endpoint de Express, por ejemplo:

``` http
POST /api/auth/register-profile
Authorization: Bearer <firebase-id-token>
Content-Type: application/json
```

El cuerpo puede contener los datos de perfil:

``` json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "phone": "3511234567"
}
```

El backend debe:

1.  Verificar el ID Token con Firebase Admin SDK.
2.  Obtener el `uid` y el email verificados desde el token, no confiar
    en valores de identidad enviados en el cuerpo.
3.  Comprobar que no exista ya un usuario vinculado a ese
    `firebase_uid`.
4.  Validar los datos de perfil.
5.  Crear el registro en la tabla `users` de MySQL.
6.  Asignar el rol permitido para ese tipo de registro.

### 4.3. Asignación de roles

El cliente nunca podrá elegir libremente su rol enviando, por ejemplo,
`"role": "admin"` en el formulario.

Para el registro público, el rol inicial será `client`.

Las cuentas de `admin`, `veterinarian` y `receptionist` deberán ser
creadas o habilitadas mediante un proceso administrativo controlado por
el backend. Esto evita que una persona pueda registrarse por su cuenta
con privilegios elevados.

### 4.4. Relación entre Firebase y MySQL

Ejemplo conceptual después de un registro exitoso:

**Firebase Authentication**

``` text
uid: "firebase_abc123"
email: "juan@gmail.com"
emailVerified: false
```

**MySQL --- tabla `users`**

    id firebase_uid      first_name   last_name   email            role
  ---- ----------------- ------------ ----------- ---------------- --------
    15 firebase_abc123   Juan         Pérez       juan@gmail.com   client

El campo `firebase_uid` será único y permitirá relacionar la cuenta de
Firebase con el usuario de PataSana.

### 4.5. Consideraciones ante errores parciales

Firebase Authentication y MySQL son servicios diferentes; no comparten
una transacción de base de datos. Por eso, puede ocurrir que Firebase
cree la cuenta y falle la creación del perfil en MySQL.

El proceso de registro deberá contemplar reintentos seguros e
idempotentes: si se vuelve a ejecutar para un `firebase_uid` que ya
existe, no deberá crear usuarios duplicados.

También deberá existir un mecanismo administrativo o de recuperación
para detectar cuentas creadas en Firebase que todavía no tengan su
perfil correspondiente en MySQL. No se debe asumir que ambas operaciones
se revierten automáticamente entre sí.

## 5. Qué sucede cuando un usuario inicia sesión con una cuenta de Firebase Authentication

El inicio de sesión será el mismo para React y Android: ambos utilizarán
Firebase Authentication con email y contraseña.

### 5.1. Autenticación en Firebase

El usuario ingresa email y contraseña. El cliente ejecuta el método de
inicio de sesión del SDK:

``` javascript
import { signInWithEmailAndPassword } from "firebase/auth";

const credential = await signInWithEmailAndPassword(
  auth,
  email,
  password
);
```

Firebase valida las credenciales contra la cuenta registrada en Firebase
Authentication.

Si son incorrectas, el inicio de sesión falla y el cliente informa el
error correspondiente.

Si son correctas, Firebase devuelve un `UserCredential` con información
del usuario autenticado.

### 5.2. Obtención del access token

El objeto `UserCredential` no expone el ID Token como una propiedad
directa del objeto `user`. Se obtiene mediante el método `getIdToken()`:

``` javascript
const idToken = await credential.user.getIdToken();
```

El valor devuelto es una cadena JWT firmada por Firebase.

El SDK administra la sesión y la renovación del ID Token. Cuando sea
necesario, el cliente deberá obtener un token vigente mediante el SDK,
sin gestionar manualmente las claves criptográficas de Firebase.

### 5.3. Envío del token a Express

El cliente utiliza el Firebase ID Token como access token para las
peticiones protegidas:

``` http
GET /api/pets
Authorization: Bearer <firebase-id-token>
```

El mismo formato se utilizará desde React y Android.

### 5.4. Verificación del token en Express

Express utilizará Firebase Admin SDK para verificar el token:

``` javascript
const decodedToken = await admin.auth().verifyIdToken(idToken);
```

La verificación comprueba la firma y los claims relevantes del token,
incluyendo su emisor, proyecto destinatario y expiración.

Si la verificación falla, la API rechazará la petición con HTTP
`401 Unauthorized`.

La verificación criptográfica permite comprobar que el token fue emitido
por Firebase y que su contenido no fue modificado. No es necesario
guardar una copia de cada token en MySQL.

### 5.5. Identificación y autorización en MySQL

Si el token es válido, Express obtiene el `uid` y busca el usuario
correspondiente en MySQL:

``` sql
SELECT id, firebase_uid, email, role, active
FROM users
WHERE firebase_uid = ?;
```

El backend deberá comprobar que:

-   El usuario exista en MySQL.
-   El usuario esté activo.
-   La cuenta cumpla las condiciones de acceso definidas por PataSana.
-   El rol del usuario permita realizar la operación solicitada.

Si el token es válido, pero el usuario no existe o está inactivo, el
backend no debe conceder acceso. La API podrá responder con
`403 Forbidden` para una identidad autenticada que no está habilitada
para utilizar el recurso.

### 5.6. Control de acceso por roles

El rol se obtiene de MySQL y se utiliza para autorizar las operaciones.

Ejemplos:

-   `client`: consultar sus propias mascotas y turnos.
-   `veterinarian`: consultar los turnos asignados y gestionar
    información clínica según los permisos definidos.
-   `receptionist`: gestionar turnos y operaciones administrativas
    permitidas.
-   `admin`: acceder a las funcionalidades de administración.

Además de comprobar el rol, Express deberá comprobar la propiedad o el
alcance de los recursos. Por ejemplo, un cliente no debe poder consultar
las mascotas de otro cliente simplemente cambiando un identificador en
la URL.

### 5.7. Respuesta y uso de la sesión

Una vez autenticado, el cliente podrá acceder a los endpoints protegidos
enviando el Firebase ID Token como Bearer Token.

El token no se almacenará en una tabla de MySQL. Su validez se
comprobará mediante la firma y las verificaciones de Firebase Admin SDK.

En React se deberá elegir un almacenamiento seguro para la sesión. Si se
utiliza una cookie, se deberán configurar atributos como `HttpOnly`,
`Secure` y `SameSite`, además de contemplar protección CSRF. En Android
se utilizará almacenamiento privado y se evitará guardar credenciales o
tokens en texto plano.

Cuando el usuario cierre sesión, el cliente cerrará la sesión de
Firebase mediante el SDK y eliminará los datos locales de sesión. Si el
sistema requiere revocación inmediata de sesiones, se deberá implementar
y documentar el control de revocación correspondiente en el backend.

## 6. Resumen del flujo de autenticación

### Registro

``` text
React / Android
      |
      | Email, contraseña y datos de perfil
      v
Firebase Authentication
      |
      | Crea la cuenta y asigna un UID
      v
Cliente obtiene Firebase ID Token
      |
      | POST /api/auth/register-profile
      | Authorization: Bearer <token>
      v
Express verifica el token
      |
      | Obtiene UID y email verificados
      v
MySQL
      |
      | Crea users.firebase_uid y perfil
      v
Usuario registrado en PataSana
```

### Inicio de sesión

``` text
React / Android
      |
      | Email y contraseña
      v
Firebase Authentication
      |
      | Valida credenciales
      v
Cliente obtiene Firebase ID Token
      |
      | Authorization: Bearer <token>
      v
Express verifica el token con Firebase Admin
      |
      | Obtiene UID
      v
MySQL
      |
      | Busca usuario, estado y rol
      v
Express autoriza la operación
      |
      v
API REST de PataSana
```

## 7. Decisiones y límites de esta etapa

-   Firebase Authentication será el proveedor de identidad y
    credenciales.
-   El Firebase ID Token será el JWT utilizado como access token para la
    API.
-   No generaremos un segundo JWT propio mientras mantengamos esta
    decisión.
-   No guardaremos copias de los ID Tokens en MySQL.
-   MySQL conservará los usuarios de dominio, sus roles y sus relaciones
    con las entidades del negocio.
-   `users.firebase_uid` será único y vinculará MySQL con Firebase
    Authentication.
-   Los usuarios públicos se registrarán inicialmente con rol `client`.
-   Los roles privilegiados se asignarán mediante procesos
    administrativos del backend.
-   Express verificará los tokens y aplicará la autorización antes de
    acceder a los recursos.
-   Esta documentación cubre Firebase Authentication y su integración
    con Express y MySQL. Firestore se documentará por separado.
-   Firestore no almacena fotos de mascotas. Las fotos viven en MySQL y
    se sirven por la API.
