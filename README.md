# MiVida Digital · Backend (API REST)

API del proyecto **MiVida Digital**: una plataforma personal para guardar documentos importantes,
recibir alertas de vencimientos, gestionar trámites y tareas, registrar ingresos y gastos y
estimar impuestos. Es el backend de un proyecto de Tópicos Web (TecNM Celaya).

**Stack:** Node.js 20+ · Express 5 (ESM) · Supabase (PostgreSQL + Auth) · Google Drive API ·
zod (validación) · multer (subida de archivos).

> Arquitectura modular por dominios en un solo servicio (validada con el docente).
> Contrato completo de la API: `openapi.yaml` (ábrelo en <https://editor.swagger.io>).

## Contenido

1. [Estructura del proyecto](#1-estructura-del-proyecto)
2. [Integración con Supabase](#2-integración-con-supabase)
3. [Integración con el frontend](#3-integración-con-el-frontend)
4. [Cómo funciona la API](#4-cómo-funciona-la-api)
5. [Puesta en marcha (local)](#5-puesta-en-marcha-local)
6. [Variables de entorno](#6-variables-de-entorno)
7. [Despliegue en Render](#7-despliegue-en-render)
8. [Solución de problemas](#8-solución-de-problemas)
9. [Limitaciones conocidas](#9-limitaciones-conocidas)

---

## 1. Estructura del proyecto

```
src/
├── server.js            # arranca el servidor
├── app.js               # middlewares globales y montaje de rutas
├── config/              # env.js · supabase.js (clave secreta) · supabaseAuth.js (sesión) · googleOAuth.js
├── routes/              # define URLs y middlewares de cada módulo (index.js agrupa todo bajo /api)
├── controllers/         # reciben la petición y arman la respuesta (delgados)
├── services/            # lógica de negocio y consultas a Supabase / Drive
├── schemas/             # validación de entradas con zod
├── middleware/          # auth.js · seguridad.js · validar.js · subida.js · errores.js
├── errors/AppError.js   # error controlado + fábrica de errores comunes
└── utils/               # funciones puras: fechas, avisos, cálculo de impuestos, csv, cifrado, constantes
```

**Flujo de una petición**

```
Navegador → cors → express.json → sinCache → validarOrigen
          → router (/api/...) → requiereAutenticacion → validar(zod)
          → controller → service → Supabase / Drive → respuesta JSON
Cualquier error → manejarErrores → { codigo, mensaje, detalles? }
```

**Convenciones del código**

- Los servicios lanzan `AppError` (`Errores.validacion()`, `Errores.noEncontrado()`, etc.). Express 5
  reenvía los errores de funciones `async` al manejador central, así que no hace falta `try/catch`
  en los controladores.
- Tras `requiereAutenticacion`, el usuario está en `req.user`. Tras `validar(...)`, los datos limpios
  están en `req.datos.body` o `req.datos.query`.
- **Toda consulta filtra por `user_id`** del usuario autenticado: cada quien ve solo sus datos.
- Las rutas de `auth`, `session` y `drive` mantienen su lógica dentro del archivo de rutas.

## 2. Integración con Supabase

Supabase aporta **autenticación** y **base de datos**. Los archivos físicos **no** se guardan en
Supabase Storage: viven en el Google Drive de cada usuario.

### Dos clientes, dos claves

| Cliente | Clave | Para qué |
|---|---|---|
| `supabaseAuth.js` | `SUPABASE_PUBLISHABLE_KEY` | Validar y renovar la sesión del usuario (cookies) |
| `supabase.js` | `SUPABASE_SECRET_KEY` (`service_role`) | Leer y escribir las tablas desde el backend |

La clave secreta **nunca** debe llegar al frontend ni subirse a Git.

### Inicio de sesión (OAuth)

1. El navegador abre `GET /auth/login/{google|github|discord}` (navegación, no `fetch`).
2. Supabase autentica con el proveedor y redirige a `GET /auth/callback`.
3. El backend intercambia el `code` por una sesión y la guarda en **cookies httpOnly**
   (`@supabase/ssr`). El frontend nunca ve los tokens.
4. En cada petición, `requiereAutenticacion` valida la sesión con Supabase y obtiene el usuario.
5. Si el login fue con Google, se guarda la conexión de Drive; GitHub y Discord conectan Drive
   después con `GET /api/drive/conectar`.

### Seguridad de datos

- Como el backend usa `service_role` (ignora RLS), el aislamiento entre usuarios lo garantiza el
  código: cada consulta lleva `.eq('user_id', req.user.id)`.
- Segunda barrera en la base: **RLS activo** en todas las tablas; el rol `authenticated` solo tiene
  `SELECT` y `service_role` tiene permisos completos.
- Claves foráneas compuestas `(id, user_id)` impiden vincular recursos de usuarios distintos.
- Los refresh tokens de Drive se guardan **cifrados** (AES-256-GCM) con `TOKEN_ENCRYPTION_KEY`;
  las notas privadas de las fichas también.

### Tablas

| Módulo | Tablas |
|---|---|
| Perfil | `perfiles` (se crea sola al registrarse, con un trigger) |
| Bóveda | `documentos`, `archivos`, `etiquetas`, `documento_etiquetas` |
| Drive | `drive_connections` |
| Recordatorios | `recordatorios`, `notificaciones` |
| Tareas | `tareas` |
| Finanzas | `categorias_financieras`, `movimientos_financieros`, `reglas_impuestos`, `calculos_impuestos` |
| Fichas | `fichas_informacion` |

**Scripts SQL**, a ejecutar en orden en *Supabase → SQL Editor* (ajusta los nombres a tus archivos):

1. Esquema v5 (con `perfiles`, los `UNIQUE (id, user_id)` y los `GRANT` a `service_role`).
2. Parche v5.1: fechas (`recordatorios.fecha_evento` y `tareas.fecha_limite` como `date`) y columnas
   nuevas de `notificaciones`.
3. Parche de reglas: columna `tramos` y `UNIQUE (user_id, nombre)` en `reglas_impuestos`.

### Almacenamiento en Google Drive

- Carpeta fija en el Drive del usuario: `appmividadigital`.
- Scope `drive.file`: la app solo ve los archivos que ella misma crea.
- `archivos` guarda el `drive_file_id`; `documentos` guarda los metadatos (nombre, categoría, fechas)
  y apunta a su archivo.

## 3. Integración con el frontend

El frontend (React + Vite) y el backend se comunican así:

- **Todas las llamadas** son a `/api/...` con `credentials: 'include'`, para que el navegador envíe
  las cookies de sesión. El frontend no usa Supabase directamente.
- **En desarrollo**, Vite reenvía `/api` y `/auth` al backend (`server.proxy` en `vite.config.js`),
  así que el navegador ve un solo origen.
- **Login:** el frontend manda al usuario a `/auth/login/{proveedor}`. Al terminar, el backend lo
  redirige a `CLIENT_URL`.
- **Estado de la sesión:** el frontend consulta `GET /api/session` al abrir, al volver a la pestaña
  y cada cierto tiempo. Responde `{ autenticado: false }` o los datos del usuario y de Drive.
- **Protección CSRF:** las peticiones que modifican datos (POST, PUT, PATCH, DELETE) deben llevar
  `Origin` igual a `CLIENT_URL` (el navegador lo envía solo). Si no, responden `403 ORIGEN_NO_PERMITIDO`.
- **Archivos:** se suben con `multipart/form-data` (campo `archivo`, máx. 10 MB, solo PDF, JPG o PNG)
  y se descargan con `GET /api/documentos/{id}/descargar`.
- **CSV:** `GET /api/movimientos/exportar.csv` y `GET /api/calculos/exportar.csv` se abren como
  descarga (`window.open`) con los mismos filtros del listado.
- **Errores:** siempre `{ codigo, mensaje, detalles? }`. El frontend puede mostrar `mensaje` y usar
  `codigo` para casos especiales (por ejemplo `DRIVE_NO_CONECTADO` para pedir conectar Drive).

## 4. Cómo funciona la API

### Convenciones

- **Base:** `/api` (el flujo OAuth vive aparte, en `/auth`). Sin versión en la URL.
- **Autenticación:** cookies httpOnly. No hay `Authorization: Bearer`.
- **Ids:** enteros (`bigint`). Un id no numérico responde `400 VALIDACION`.
- **Fechas:** `AAAA-MM-DD`. Timestamps en ISO 8601 UTC. "Hoy" se calcula con la zona horaria del
  perfil (por defecto `America/Mexico_City`).
- **Listados:** paginan con `limit` (1 a 100, por defecto 20) y `offset`, y devuelven
  `{ datos, paginacion: { total, limit, offset } }`.
- **Campos opcionales:** `""` se trata como `null` (en un `PATCH`, `null` borra el valor).
- **Importes:** máximo 2 decimales, moneda siempre MXN.

### Módulos

| Prefijo | Qué hace |
|---|---|
| `GET /api/health` | Estado del servidor y de Supabase |
| `/api/session` | Sesión actual (usuario y estado de Drive) |
| `/auth/*` | Login OAuth, callback y logout |
| `/api/drive/*` | Conectar y desconectar Google Drive |
| `/api/perfil` | Datos personales y zona horaria |
| `/api/categorias`, `/api/etiquetas` | Clasificación de documentos |
| `/api/documentos` | Bóveda: subir, buscar, filtrar, editar, descargar y eliminar |
| `/api/archivos` | Archivos sueltos (conservado del prototipo) |
| `/api/recordatorios`, `/api/notificaciones`, `/api/calendario` | Fechas importantes, alertas y próximos eventos |
| `/api/tareas` | Trámites y tareas con estado, prioridad y fecha límite |
| `/api/categorias-financieras`, `/api/movimientos` | Ingresos y gastos |
| `/api/reglas-impuestos`, `/api/calculos` | Calculadora de impuestos e historial |
| `/api/fichas` | Información administrativa (pólizas, contratos) |

### Reglas de negocio destacadas

- **Recordatorio automático:** todo documento con `fecha_vencimiento` tiene un recordatorio
  (`vencimiento_documento`) que el sistema crea, actualiza y elimina junto con el documento.
- **Avisos:** a las 09:00 hora local del usuario, 30, 7 y 1 día antes. Los avisos que ya pasaron se
  omiten; si faltan de 1 a 6 días se agrega un aviso para mañana (salvo que ya coincida con uno
  normal).
- **Sin proceso en segundo plano:** una notificación "se envía" cuando su hora ya pasó y el usuario
  consulta `GET /api/notificaciones` o `/api/notificaciones/contador`. Por ahora solo hay canal `app`.
- **Calendario:** une vencimientos de documentos, recordatorios activos y tareas abiertas.
- **Datos iniciales por usuario:** la primera consulta crea una semilla **solo si no tiene ninguna**:
  categorías financieras (ingresos y gastos) y una regla de ejemplo, *RESICO personas físicas 2026
  (ilustrativa)*, con la tabla de tasas de los arts. 113-E y 113-F de la LISR. Lo que el usuario ya
  tenga prevalece.
- **Cálculo de impuestos:** es una **estimación informativa**, no asesoría fiscal. Suma los
  movimientos del periodo (mensual o anual), aplica la regla y puede simularse
  (`POST /api/calculos/simular`) o guardarse (`POST /api/calculos`). Cada cálculo guarda una copia de
  la regla usada. Los importes se calculan en centavos para evitar errores de redondeo.
- **CSV:** UTF-8 con BOM. En las columnas de texto se neutraliza la inyección de fórmulas de Excel
  (valores que empiezan con `=`, `+`, `-` o `@`). Máximo 20,000 filas.
- **Fichas:** las `notas_privadas` se cifran y solo se devuelven en el detalle. Una ficha se vincula
  a un documento; sus tareas y recordatorios son los de ese documento.

### Formato de errores

```json
{
  "codigo": "VALIDACION",
  "mensaje": "Los datos enviados no son válidos.",
  "detalles": [{ "campo": "fecha_vencimiento", "mensaje": "Debe ser posterior a la de emisión." }]
}
```

Códigos: `VALIDACION` (400), `NO_AUTENTICADO` (401), `ORIGEN_NO_PERMITIDO` (403), `NO_ENCONTRADO` (404),
`CONFLICTO` (409), `DRIVE_NO_CONECTADO` (409), `ARCHIVO_MUY_GRANDE` (413), `TIPO_NO_PERMITIDO` (415),
`ERROR_DRIVE` (502), `DRIVE_NO_DISPONIBLE` (503), `ERROR_INTERNO` y `ERROR_BD` (500).

## 5. Puesta en marcha (local)

### Requisitos

- Node.js 20 o superior y npm.
- Un proyecto de **Supabase**.
- Un proyecto de **Google Cloud** con la *Google Drive API* habilitada y un cliente OAuth
  (tipo "Aplicación web").
- Opcional: apps OAuth de GitHub y Discord, si quieres esos inicios de sesión.

### Pasos

**1. Instalar dependencias** (en la carpeta del backend):

```bash
npm install
```

**2. Supabase**

- Ejecuta los scripts SQL de la sección 2, en orden.
- En *Authentication → Providers* activa Google (y GitHub o Discord si los usarás).
- En *Authentication → URL Configuration*:
  - *Site URL*: el valor de `CLIENT_URL`.
  - *Redirect URLs*: `API_URL/auth/callback` (por ejemplo `http://localhost:3000/auth/callback`).
- Copia la URL del proyecto y las claves desde *Project Settings → API Keys*.

**3. Google Cloud**

- En *Credenciales*, abre el cliente OAuth y agrega estas **URIs de redirección autorizadas**:
  - `https://<tu-proyecto>.supabase.co/auth/v1/callback`
  - `API_URL/api/drive/callback` (por ejemplo `http://localhost:3000/api/drive/callback`)
- En la pantalla de consentimiento agrega el scope `drive.file`.
- Si la app está en modo *Testing*, los tokens de Drive caducan a los 7 días: publícala
  ("En producción") antes de una demostración.

**4. Variables de entorno**

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # pégalo en TOKEN_ENCRYPTION_KEY
```

Completa el `.env` (ver sección 6).

**5. Arrancar**

```bash
npm run dev      # desarrollo, con recarga automática (nodemon)
npm start        # producción
```

**6. Verificar**

```bash
curl http://localhost:3000/api/health
# {"servidor":"funcionando","supabase":"conectado"}
```

Después levanta el frontend (normalmente en `http://localhost:5173`) e inicia sesión.

## 6. Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `SUPABASE_URL` | Sí | URL del proyecto de Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | Sí | Clave pública (solo valida la sesión) |
| `SUPABASE_SECRET_KEY` | Sí | Clave secreta `service_role`. **Solo backend** |
| `GOOGLE_CLIENT_ID` | Sí | Cliente OAuth de Google |
| `GOOGLE_CLIENT_SECRET` | Sí | Secreto del cliente de Google |
| `TOKEN_ENCRYPTION_KEY` | Sí | 32 bytes en base64 (cifra tokens de Drive y notas privadas) |
| `CLIENT_URL` | No | URL del frontend, sin `/` final. Por defecto `http://localhost:5173` |
| `API_URL` | No | URL pública desde la que el navegador llega a la API, sin `/` final. Por defecto `http://localhost:PORT` |
| `PORT` | No | Puerto. Por defecto 3000 |
| `NODE_ENV` | No | `production` activa cookies `Secure` |
| `COOKIE_SAMESITE` | No | `lax` o `none`. Por defecto `lax` en desarrollo y `none` en producción |
| `COOKIE_DOMAIN` | No | Dominio compartido (por ejemplo `.midominio.com`) |
| `COOKIE_SECURE` | No | Fuerza cookies `Secure` fuera de producción |

El servidor **no arranca** si falta una variable obligatoria, si `TOKEN_ENCRYPTION_KEY` no tiene
32 bytes o si `COOKIE_SAMESITE=none` se usa sin HTTPS.

> No subas `.env` a Git. Las credenciales de Google se comparten dentro del equipo; si alguien
> restablece el secreto en Google Cloud, todos deben actualizar su `.env`.

## 7. Despliegue en Render

Se usan dos servicios: un **Web Service** (este backend) y un **Static Site** (el frontend).

**Web Service (backend)**

- Build command: `npm install` · Start command: `npm start`.
- Variables: las de la sección 6.

**Static Site (frontend)**

- Agrega dos reglas **Rewrite** para que el navegador vea un solo dominio (las cookies funcionan
  como de primera parte y se evitan bloqueos entre `onrender.com`):

  | Origen | Destino |
  |---|---|
  | `/api/*` | `https://TU-BACKEND.onrender.com/api/*` |
  | `/auth/*` | `https://TU-BACKEND.onrender.com/auth/*` |

  (verifica la sintaxis exacta en la documentación de Render).

**Valores en el backend**

```
NODE_ENV=production
CLIENT_URL=https://mi-front.onrender.com
API_URL=https://mi-front.onrender.com      # apunta al FRONTEND, porque es quien reenvía a la API
COOKIE_SAMESITE=lax
```

Con `API_URL` apuntando al frontend, las redirecciones registradas deben ser
`https://mi-front.onrender.com/auth/callback` (Supabase) y
`https://mi-front.onrender.com/api/drive/callback` (Google).

**Plan gratuito:** el servicio se duerme tras un rato sin tráfico y la primera petición tarda en
responder. Por eso no hay procesos programados: las notificaciones se calculan al consultarlas.

## 8. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Falta la variable X` al arrancar | `.env` incompleto | Completar el `.env` y reiniciar |
| `500 ERROR_BD` y el log dice `permission denied for table X` | Falta el `GRANT` a `service_role` | `GRANT SELECT, INSERT, UPDATE, DELETE ON public.X TO service_role;` |
| El log dice `column ... does not exist` | El esquema SQL no coincide con el código | Aplicar los scripts SQL completos y en orden |
| El log dice `Could not find a relationship ...` | Caché de esquema desactualizada | `NOTIFY pgrst, 'reload schema';` en el SQL Editor |
| `503 DRIVE_NO_DISPONIBLE` o `invalid_client` en el log | `GOOGLE_CLIENT_ID` o `GOOGLE_CLIENT_SECRET` incorrectos | Revisar el `.env` (sin comillas ni espacios) y reiniciar |
| `409 DRIVE_NO_CONECTADO` | El usuario no tiene Drive conectado | Conectarlo desde `/api/drive/conectar` |
| `403 ORIGEN_NO_PERMITIDO` | `Origin` distinto de `CLIENT_URL` | Revisar `CLIENT_URL` y que el frontend llame desde ese origen |
| No se guarda la sesión / siempre `autenticado: false` | Cookies bloqueadas | Revisar `COOKIE_SAMESITE`, HTTPS y las URLs de redirección |
| Un usuario no ve las etiquetas de otro | Es el diseño: los datos son por usuario | Cada usuario crea las suyas |
