# AquaChile — Backend de Reclutamiento y Evaluación Psicolaboral

API REST en **Node.js + Express 5** para el MVP de AquaChile. Persiste en
**PGlite** (PostgreSQL embebido en un directorio local) y puede usar
**PostgreSQL** en la nube definiendo `DATABASE_URL`. Incluye autenticación
**JWT con refresh token**, validación de dominio corporativo y **Entra ID
simulado**, roles, postulaciones con **carpeta privada** (currículum, informe y
transcripción), evaluaciones, bitácora, análisis de CV con **Groq** como apoyo y
**notificaciones transaccionales reales con Resend**.

## Requisitos

- Node.js 20 o superior.
- No requiere instalar PostgreSQL: PGlite crea la base en `backend/data/aquachile`.

## Instalación

```bash
cd backend
npm install
cp .env.example .env
# Edita .env y agrega GROQ_API_KEY y RESEND_API_KEY
npm run dev
```

La API queda en `http://localhost:3001` y la documentación Swagger en
`http://localhost:3001/api/docs`.

## Variables de entorno

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto HTTP | `3001` |
| `PGLITE_DIR` | Directorio de la base local | `./data/aquachile` |
| `DATABASE_URL` | PostgreSQL externo (opcional) | vacío |
| `JWT_SECRET` | Secreto del access token | valor de desarrollo |
| `JWT_REFRESH_SECRET` | Secreto del refresh token | valor de desarrollo |
| `ACCESS_TOKEN_TTL` | Vigencia del access token | `15m` |
| `REFRESH_TOKEN_DAYS` | Días de sesión | `7` |
| `CORS_ORIGIN` | Orígenes permitidos, separados por coma | `http://localhost:5173,...` |
| `GROQ_API_KEY` | API key de Groq | vacío (IA deshabilitada) |
| `GROQ_MODEL` | Modelo de Groq | `openai/gpt-oss-120b` |
| `RESEND_API_KEY` | API key de Resend | vacío (correos omitidos) |
| `RESEND_FROM` | Remitente validado en Resend | `AquaChile Reclutamiento <onboarding@resend.dev>` |
| `RESEND_TEST_RECIPIENT` | Modo demostración: redirige todos los correos a esta casilla | vacío |
| `CORREOS_HABILITADOS` | Activa/desactiva el envío real | `true` |
| `MAX_CV_BYTES` | Tamaño máximo del CV | `5242880` |
| `RATE_LIMIT_DISABLED` | Desactiva límites (solo pruebas) | `false` |

> `backend/.env` no se versiona. Nunca subas las API keys al repositorio.

## Scripts

```bash
npm run dev             # Servidor con recarga automática
npm start               # Servidor de producción
npm test                # Pruebas (PGlite en memoria)
npm run test:coverage   # Cobertura con umbral mínimo de 85%
```

## Base de datos

El esquema se crea automáticamente al iniciar (`src/db/schema.sql`) y se
siembran datos demo idempotentes (`src/db/seed.js`). Para borrar los datos
locales, detén el servidor y elimina `backend/data/aquachile`.

Con PostgreSQL externo basta definir `DATABASE_URL`; el arranque crea las
tablas y los datos demo si la base está vacía.

## Usuarios demo

| Rol | Correo | Contraseña |
|---|---|---|
| ANALISTA | `analista@aquachile.cl` | `AquaChile2026!` |
| EVALUADOR | `evaluador@aquachile.cl` | `AquaChile2026!` |
| JEFATURA | `jefatura@aquachile.cl` | `AquaChile2026!` |

## Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado del servicio |
| `POST` | `/api/auth/login` | Login corporativo; devuelve access token y cookie de refresh |
| `POST` | `/api/auth/entra` | Entra ID simulado para cuentas `@aquachile.cl` |
| `POST` | `/api/auth/refresh` | Renueva el access token |
| `POST` | `/api/auth/logout` | Revoca el refresh token |
| `GET` | `/api/auth/me` | Usuario autenticado |
| `GET` | `/api/publico/ofertas` | Ofertas publicadas y vigentes |
| `GET` | `/api/publico/ofertas/:id` | Detalle público |
| `POST` | `/api/publico/postulaciones` | Postulación multipart con CV |
| `GET` | `/api/publico/postulaciones/:folio` | Consulta por folio y correo |
| `GET/POST` | `/api/candidatos` | Listado y alta de candidatos |
| `GET/POST` | `/api/ofertas` | Ofertas, incluidos borradores |
| `PATCH` | `/api/ofertas/:id/estado` | Borrador, Publicada o Cerrada |
| `GET/POST` | `/api/solicitudes` | Bandeja y solicitudes de evaluación |
| `PUT` | `/api/solicitudes/:id/evaluacion` | Evaluación psicolaboral |
| `GET` | `/api/solicitudes/:id/bitacora` | Historial de estados |
| `POST` | `/api/solicitudes/:id/analisis` | Análisis de CV con Groq |
| `PATCH` | `/api/solicitudes/:id/analisis/revision` | Revisión humana obligatoria |
| `GET` | `/api/postulaciones` | Postulaciones y carpetas CV |
| `GET` | `/api/postulaciones/:id/cv` | Descarga privada del currículum |
| `POST` | `/api/postulaciones/:id/documentos` | Sube/reemplaza informe o transcripción (multipart) |
| `GET` | `/api/postulaciones/:id/documentos/:tipo` | Descarga privada de informe o transcripción |
| `GET` | `/api/dashboard` | Métricas del proceso |
| `GET` | `/api/ia/estado` | Estado de la integración Groq |
| `GET` | `/api/notificaciones` | Bitácora de correos Resend (ANALISTA/JEFATURA) |
| `GET` | `/api/notificaciones/estado` | Configuración y modo de Resend |
| `POST` | `/api/notificaciones/prueba` | Envía un correo de prueba real (ANALISTA) |

La especificación completa está en [`src/docs/openapi.yaml`](src/docs/openapi.yaml)
y se publica en Swagger UI.

## Seguridad y datos personales

- Access token JWT de corta duración y refresh token rotativo en cookie
  `HttpOnly` (`SameSite=Lax`).
- Solo se aceptan cuentas con dominio `@aquachile.cl`; Entra ID es una
  simulación funcional sin registro en Azure.
- Roles `ANALISTA`, `EVALUADOR` y `JEFATURA`; el evaluador solo ve sus
  solicitudes y la carpeta privada de candidatos asignados. La jefatura no
  descarga documentos.
- Los currículums, informes y transcripciones se guardan en `BYTEA` dentro de
  una carpeta lógica (`CV-AÑO-NÚMERO-NOMBRE`) y solo se descargan con
  autenticación.
- Validación de firma real del archivo (PDF/DOC/DOCX; TXT solo para
  transcripción), hash SHA-256 y límite de 5 MB.
- La transcripción exige autorización explícita y no se descarga sin ella.
- `helmet`, CORS restringido, rate limit en login y postulaciones públicas.
- El análisis de IA queda marcado como pendiente hasta que una persona
  registra la revisión.
- Los correos transaccionales se envían a través de Resend sin adjuntar
  currículums ni informes; cada envío queda en la tabla `correos` con estado,
  destinatario e ID de proveedor.

## Notificaciones con Resend

El servicio `src/services/correos.js` compone versiones HTML y texto plano y
hace `POST` a `https://api.resend.com/emails` con `fetch` y timeout de 15
segundos. Nunca lanza excepciones: si el proveedor falla, el flujo de
reclutamiento continúa y el error queda registrado.

| Evento | Tipo | Destinatario |
|---|---|---|
| Postulación desde el portal | `postulacion_recibida` | Correo del postulante |
| Postulación desde el portal | `nueva_postulacion` | Analistas activos |
| Creación o reasignación de solicitud | `asignacion` | Responsable asignado |
| Cambio de estado | `cambio_estado` | Correo del candidato |
| Evaluación con `finalizar=true` | `finalizacion` | Correo del candidato |
| Verificación manual | `prueba` | Casilla indicada o configurada |

La tabla `correos` guarda `estado` (`enviado`, `error`, `omitido`),
`destinatario_original` (la dirección real antes del modo demostración),
`proveedor_id` y el detalle del error. Las respuestas de postulación,
asignación, cambio de estado y cierre incluyen un resumen `notificaciones`.

En pruebas, `tests/setup.js` limpia `RESEND_API_KEY` y el servicio bloquea
envíos reales con `NODE_ENV=test`; además, la suite simula `fetch`.

## IA con Groq

El análisis extrae texto del CV (PDF o DOCX), lo envía a Groq con un prompt
estructurado y guarda puntaje, requisitos, preguntas sugeridas, faltantes y
limitaciones. **No toma decisiones de contratación**. Si `GROQ_API_KEY` no
está configurada, la API responde `503` y la interfaz deshabilita el botón.

## Pruebas

La suite usa PGlite en memoria y mockea Groq y Resend, por lo que no consume
tokens ni envía correos reales. Al cierre de esta entrega:

- **103 pruebas backend** en 11 archivos.
- Cobertura: **98.36% statements, 87.41% branches, 96.73% functions, 98.85% lines**.

## Despliegue

Consulta [`../docs/DESPLIEGUE.md`](../docs/DESPLIEGUE.md). El despliegue
elegido es local; también se incluyen `Dockerfile` y `render.yaml` como
alternativa documentada.
