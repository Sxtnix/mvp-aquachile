# Informe de pruebas — MVP de Reclutamiento y Evaluación Psicolaboral AquaChile

## 1. Alcance

Se probaron por separado **frontend** y **backend**, con umbral mínimo de
**85%** en statements, branches, functions y lines.

| Suite | Herramientas | Pruebas | Enfoque |
|---|---|---|---|
| Frontend | Vitest + Testing Library + jsdom | **224** | Componentes, páginas, Kanban, panel de jefatura, rutas protegidas, cliente REST, contexto API/local, IA y CV |
| Backend | Vitest + Supertest + PGlite en memoria | **95** | Auth, roles, CRUD, postulaciones multipart, CV privado, IA, dashboard y errores |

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
Test Files  28 passed (28)
     Tests  224 passed (224)
```

```
File               | % Stmts | % Branch | % Funcs | % Lines
-------------------|---------|----------|---------|--------
All files          |   93.3 |    85.5 |   93.93 |   95.22
 src/api           |  87.59 |    76.92 |   88.88 |   90.51
 src/components    |  87.01 |    85.84 |   85.71 |    91.3
 src/context       |  94.52 |    81.04 |     100 |   97.22
 src/pages         |  91.11 |     82.3 |   89.05 |   93.46
 src/utils         |  95.42 |    91.53 |     100 |   95.84

Statements   : 93.3% (1227/1315)
Branches     : 85.5% (1133/1325)
Functions    : 93.93% (341/363)
Lines        : 95.22% (1136/1193)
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

**Contexto (`src/context/AppContext.test.jsx`)**
- Hidratación de sesión y datos desde el servicio API.
- Persistencia de todas las mutaciones con verbo y ruta correctos.
- Manejo de error de persistencia y recarga.
- Postulación pública, análisis IA, revisión y descarga de CV.
- Login, logout y recarga.
- Modo local: datos demo y rechazo explícito de funciones que requieren API.
- Perfil evaluador (filtrado de solicitudes) y rol desconocido (jefatura).

**Rutas y sesión**
- `RutaProtegida`: estado de carga, redirección a login y contenido autorizado.
- `LoginPage`: formulario, cuentas demo, login exitoso, error y redirección si
  ya hay sesión.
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
- Postulaciones: tabla, carpeta, descarga, error de descarga y modo local.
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
  resumen de casos activos y vencidos; carga por responsable; casos vencidos por
  entrevista pasada o más de 30 días abiertos; estados vacíos y limpieza de
  filtros. El dashboard lo muestra solo con perfil jefatura.
- IA: análisis completo, generación, revisión humana, errores, IA no
  configurada, sin currículum y casos límite.
- Componentes: `BuscadorExpandible`, `BarraFiltros`, `BandejaSolicitudes`,
  `TableroSolicitudes`, `PanelJefatura`, `AnalisisIa`, `EtiquetaEstado`,
  `AvisoSimulacion`.

**Utilidades**
- Fechas ISO, diferencias, formato y fechas futuras.
- Selectores de indicadores, filtros, resumen del portal, carga por responsable
  y detección de casos vencidos.
- Validaciones de candidato, solicitud, evaluación, oferta y postulación
  pública, incluido el nuevo campo **Departamento**.

## 4. Resultado backend

```
Test Files  11 passed (11)
     Tests  95 passed (95)
```

```
File               | % Stmts | % Branch | % Funcs | % Lines
-------------------|---------|----------|---------|--------
All files          |   98.32 |    87.06 |   96.51 |   98.74

Statements   : 98.32% (823/837)
Branches     : 87.06% (471/541)
Functions    : 96.51% (166/172)
Lines        : 98.74% (788/798)
```

Cumple el mínimo de 85% en las cuatro métricas.

### Escenarios backend relevantes

- **Autenticación:** login válido, credenciales incorrectas, formato inválido,
  cuenta deshabilitada, refresh con rotación, logout, `/me`, token inválido y
  usuario deshabilitado después del login.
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
- La entrega final de Resend depende de que el dominio/remitente esté validado
  en la cuenta y de la cuota disponible; el sistema registra el error y no
  bloquea el proceso de reclutamiento.
