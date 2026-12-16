# Informe de pruebas — MVP de Reclutamiento y Evaluación Psicolaboral AquaChile

## 1. Alcance

Se probaron por separado **frontend** y **backend**, con umbral mínimo de
**85%** en statements, branches, functions y lines.

| Suite | Herramientas | Pruebas | Enfoque |
|---|---|---|---|
| Frontend | Vitest + Testing Library + jsdom | **240** | Componentes, páginas, Kanban, panel de jefatura, carpeta privada, tutorial, Entra ID, rutas protegidas, cliente REST, contexto API/local, IA y CV |
| Backend | Vitest + Supertest + PGlite en memoria | **103** | Auth y dominio corporativo, Entra ID, roles, CRUD, postulaciones multipart, carpeta privada, IA, dashboard y errores |

## 2. Cómo ejecutar

```bash
# Frontend
cd vcm-psicolaboral
npm test
npm run test:coverage
npm run lint
npm run build

# Backend
cd ../backend
npm test
npm run test:coverage
```

La cobertura HTML se genera en `coverage/` de cada proyecto.

## 3. Resultado frontend

```
Test Files  29 passed (29)
     Tests  240 passed (240)
```

```
File               | % Stmts | % Branch | % Funcs | % Lines
-------------------|---------|----------|---------|--------
All files          |  94.06 |    85.56 |   95.07 |   95.88
 src/api           |  88.57 |    77.77 |   90.32 |   91.33
 src/components    |     98 |    88.88 |      96 |   99.12
 src/context       |  94.91 |    81.36 |     100 |   97.43
 src/pages         |  91.96 |    83.04 |   90.84 |   94.29
 src/utils         |  95.42 |    91.53 |     100 |   95.84

Statements   : 94.06% (1380/1467)
Branches     : 85.56% (1239/1448)
Functions    : 95.07% (386/406)
Lines        : 95.88% (1283/1338)
```

Cumple el mínimo de 85% en las cuatro métricas.

### Escenarios frontend relevantes

**Cliente API (`src/api/cliente.test.js`)**
- Login, logout y propagación de errores de credenciales.
- Renovación automática ante `401`, con reintento y rotación de token.
- Fallo de refresh, errores de red y traducción de códigos HTTP.
- Respuestas JSON y texto plano; lectura de `detalles` de validación.
- Carga completa de candidatos, ofertas, solicitudes, evaluaciones,
  bitácora, postulaciones y estado de IA.
- Tolerancia a fallos parciales.
- Postulación `multipart/form-data` con un `File` real.
- Descarga de CV como `blob`, análisis y revisión de IA.
- Login con Entra ID simulado, subida y descarga de documentos de carpeta
  privada (`multipart` y `blob`).

**Contexto (`src/context/AppContext.test.jsx`)**
- Hidratación de sesión y datos desde el servicio API.
- Persistencia de todas las mutaciones con verbo y ruta correctos.
- Manejo de error de persistencia y recarga.
- Postulación pública, análisis IA, revisión y descarga de CV.
- Subida y descarga de informe/transcripción, login tradicional y Entra ID.
- Login, logout y recarga.
- Modo local: datos demo y rechazo explícito de funciones que requieren API.
- Perfil evaluador (filtrado de solicitudes) y rol desconocido (jefatura).

**Rutas y sesión**
- `RutaProtegida`: estado de carga, redirección a login y contenido autorizado.
- `LoginPage`: formulario, cuentas demo, login exitoso, error, redirección si
  ya hay sesión y acceso con Entra ID (dominio, cuenta inexistente y error).
- `App` en modo API: sesión real, enlace a postulaciones, cierre de sesión y
  portal público.

**Páginas y componentes**
- Candidatos: listado, filtros, creación, edición, solo lectura, borrado y
  validaciones.
- Ofertas: filtros en una fila, búsqueda expandible, cierre, publicación,
  edición, borrador sin fecha de publicación y permisos.
- Portal público: ofertas vigentes, filtros, cierre próximo, vacío y limpieza.
- Postulación: validaciones, archivo real, folio, carpeta y oferta no
  disponible.
- Postulaciones: tabla, carpeta, descarga, error de descarga, carpeta privada
  desplegable, subida de informe/transcripción, autorización obligatoria,
  límite de 5 MB y modo local.
- Tutorial guiado: pasos por rol, avance, navegación, cierre con `Esc`, enlace
  activo y apertura desde `Layout`.
- Notificaciones: bitácora Resend, resumen, filtros, envío de prueba,
  destinatario opcional, error de envío, restricción para evaluador y modo
  local sin backend.
- Solicitudes: creación, permisos, fechas, evaluación, bitácora, cambio de
  estado y detalle con CV/IA; alternancia entre vista Lista y Kanban y filtrado
  de solicitudes asignadas al evaluador.
- Tablero Kanban: columnas por estado, contadores, tarjetas, estado vacío,
  valores por defecto, modo solo consulta y movimiento por selector o arrastre
  para el evaluador.
- Panel de jefatura: filtros por texto, estado, familia, responsable y fechas;
  cinco indicadores (postulaciones, pendientes, entrevistas agendadas, en curso
  y finalizadas); resumen de casos activos y vencidos; carga por responsable;
  casos vencidos por entrevista pasada o más de 30 días abiertos; estados vacíos
  y limpieza de filtros. El dashboard lo muestra solo con perfil jefatura.
- IA: análisis completo, generación, revisión humana, errores, IA no
  configurada, sin currículum y casos límite.
- Componentes: `BuscadorExpandible`, `BarraFiltros`, `BandejaSolicitudes`,
  `TableroSolicitudes`, `PanelJefatura`, `CarpetaPrivada`, `TutorialGuiado`,
  `AnalisisIa`, `EtiquetaEstado`, `AvisoSimulacion`.

**Utilidades**
- Fechas ISO, diferencias, formato y fechas futuras.
- Selectores de indicadores, filtros, resumen del portal, carga por responsable
  y detección de casos vencidos.
- Validaciones de candidato, solicitud, evaluación, oferta y postulación
  pública, incluido el nuevo campo **Departamento**.

## 4. Resultado backend

```
Test Files  11 passed (11)
     Tests  103 passed (103)
```

```
File               | % Stmts | % Branch | % Funcs | % Lines
-------------------|---------|----------|---------|--------
All files          |   98.36 |    87.41 |   96.73 |   98.85

Statements   : 98.36% (900/915)
Branches     : 87.41% (528/604)
Functions    : 96.73% (178/184)
Lines        : 98.85% (863/873)
```

Cumple el mínimo de 85% en las cuatro métricas.

### Escenarios backend relevantes

- **Autenticación:** login válido, credenciales incorrectas, formato inválido,
  cuenta deshabilitada, rechazo de dominios distintos de `@aquachile.cl`,
  **Entra ID simulado** (éxito, correo inválido, cuenta inexistente y cuenta
  deshabilitada), refresh con rotación, logout, `/me`, token inválido y usuario
  deshabilitado después del login.
- **Roles:** analista administra; evaluador solo sus solicitudes; jefatura
  consulta sin modificar; `403` cuando corresponde.
- **Candidatos:** listado, filtros, CRUD, duplicados, validación, 404 y 400.
- **Ofertas:** CRUD, filtros, publicación con fecha automática, cierre,
  borradores, postulaciones asociadas y bloqueo de borrado con postulaciones.
- **Solicitudes:** filtros por rol, detalle con evaluación/bitácora/análisis,
  CRUD, cambios de estado, bitácora, evaluación upsert, finalización y
  permisos.
- **Postulaciones públicas:** solo ofertas publicadas, postulación multipart,
  carpeta lógica, hash SHA-256, reutilización de candidato, duplicados,
  formatos y firmas inválidas, tamaño, oferta vencida y consulta por folio.
- **CV privado:** descarga autorizada, `Content-Disposition`, `no-store`,
  restricciones para jefatura y evaluador no asignado.
- **Carpeta privada:** subida y reemplazo de informe (PDF/DOC/DOCX) y
  transcripción (PDF/DOC/DOCX/TXT), validación de tipo, extensión, firma,
  tamaño, autorización obligatoria, descarga con control de acceso, bloqueo de
  transcripción sin autorización y `404` cuando falta el documento.
- **IA:** estado de configuración, generación con Groq mockeado, consulta,
  revisión humana, falta de key (`503`), solicitud sin CV (`422`) y permisos.
- **Dashboard:** métricas globales, filtrado del evaluador, jefatura y salud.
- **Notificaciones Resend:** confirmación al postulante, aviso a analistas,
  asignación, avance y cierre; registro de estados `enviado`, `error` y
  `omitido`; ID de proveedor; fallo de red y de base sin bloquear el flujo;
  correo de prueba; filtros de bitácora; permisos ANALISTA/JEFATURA; ausencia
  de adjuntos y de contenido del CV en el cuerpo del correo.
- **Infraestructura:** migración y seed idempotente, PGlite en memoria y en
  disco, transacciones commit/rollback, serializadores y OpenAPI.
- **Errores:** ruta inexistente, JSON malformado, CORS permitido/rechazado y
  límites de archivo.

## 5. Prueba de humo con servicios reales

Se levantó el backend con PGlite persistente y se verificó:

1. `GET /api/health` → `estado: ok`, `baseDatos: pglite`,
   `iaConfigurada: true`, `correosConfigurados: true`.
2. Login del analista → access token y usuario correcto.
3. `GET /api/dashboard` → métricas y solicitudes.
4. Postulación pública con un **PDF real** de 204.820 bytes:
   folio `AQ-2026-B8F186`, carpeta
   `CV-2026-000001-PRUEBA-SMOKE-CV`, solicitud creada.
5. `POST /api/solicitudes/34/analisis` con Groq real
   (`openai/gpt-oss-120b`): análisis estructurado con 4 requisitos y 6
   preguntas.
6. `PATCH .../analisis/revision` → revisión humana registrada.
7. `GET /api/postulaciones/1/cv` → `application/pdf`, 204.820 bytes,
   `Content-Disposition: attachment` y `Cache-Control: private, no-store`.
8. Limpieza del candidato de prueba.

### Verificación real de Resend (15/12/2026)

Con `RESEND_API_KEY` cargada solo en `backend/.env` y
`RESEND_TEST_RECIPIENT=diegoxmegalala@gmail.com`, se ejecutó:

1. `POST /api/notificaciones/prueba` → `estado: enviado`,
   ID Resend `01a27afa-b693-7bde-82be-d217d7d77e3a`.
2. Postulación pública de prueba (`AQ-2026-2C16E0`) → confirmación al
   postulante (`01a27afa-f8d2-7eab-9335-ad571db7db26`) y aviso al analista
   (`01a27afa-f980-788d-a7db-848ed85ae3a0`).
3. Asignación a la evaluadora → `01a27afa-fa4c-7758-8091-07d7f1d4e137`.
4. Cambio a **En proceso** → `01a27afa-fb03-7046-a2a4-f4c759f29da3`.
5. Evaluación con `finalizar=true` → cierre
   `01a27afa-fc29-7193-bb96-dcc2fd0f445e`.
6. `GET /api/notificaciones` mostró los seis registros en estado `enviado`,
   con destinatario real conservado en `destinatarioOriginal`.

Los seis correos fueron aceptados por Resend y quedaron registrados en la
tabla `correos`; la entrega final en la casilla puede comprobarse en Gmail con
los asuntos y fechas correspondientes. La prueba confirma el flujo completo
frontend-backend-base-IA-CV-correo sin exponer la API key en el repositorio.

## 6. Decisiones de prueba

- Los tests automatizados de IA y de correo **mockean `fetch`**, por lo que no
  consumen tokens ni envían correos reales.
- El backend usa PGlite en memoria por archivo de prueba, garantizando
  aislamiento y velocidad.
- El frontend prueba el modo API con un servicio falso inyectado y conserva
  pruebas del modo local para no perder la lógica del reducer.
- Se prueba el comportamiento visible para el usuario (roles, textos, estados,
  errores) en lugar de detalles de implementación.
- El umbral de cobertura quedó configurado en el backend; el frontend se
  verificó contra el mismo mínimo exigido.

## 7. Riesgos residuales

- PGlite no soporta múltiples procesos; para producción se recomienda
  PostgreSQL.
- La calidad del análisis de IA depende del texto extraíble del CV; documentos
  escaneados como imagen pueden producir resultados limitados.
- No se automatizó un navegador real (E2E con Playwright); se cubrió con
  Testing Library y pruebas de humo manuales.
- Entra ID es una simulación funcional: los tests validan dominio, cuenta y
  emisión de sesión, no la federación real con Microsoft.
- Google Calendar/Meet no se probó porque la integración fue cancelada por
  decisión del usuario y está fuera del alcance.
- La entrega final de Resend depende de que el dominio/remitente esté validado
  en la cuenta y de la cuota disponible; el sistema registra el error y no
  bloquea el proceso de reclutamiento.
