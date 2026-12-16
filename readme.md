# MVP de Reclutamiento y Evaluación Psicolaboral — AquaChile

Proyecto de Vinculación con el Medio de **Desarrollo Full Stack II (DSY1104)**.
Aplicación web full stack que centraliza candidatos, ofertas, postulaciones,
currículums, solicitudes y evaluaciones psicolaborales de AquaChile, con
autenticación por roles y análisis de IA como apoyo.

> **Etapa actual:** MVP full stack terminado y desplegado localmente.
> Frontend React + Backend Node/Express + PGlite persistente + Groq +
> notificaciones reales con Resend + **Entra ID simulado** con validación del
> dominio corporativo `@aquachile.cl`. La sesión, los datos, los currículums, la
> carpeta privada de cada postulación y la bitácora de correos sobreviven a
> recargas y reinicios.

---

## Contexto y problema

AquaChile es una empresa salmonera del sur de Chile. Su área de Reclutamiento y
Selección coordinaba el proceso con planillas, Planner, correos y chats, sin un
punto único de verdad. Eso generaba pérdida de visibilidad, seguimiento manual y
riesgo sobre datos personales y currículums.

## Solución

Un MVP que centraliza:

1. Registro y consulta de candidatos con departamento, familia y origen.
2. Ofertas laborales completas: modalidad, funciones, requisitos, beneficios,
   sueldo, vacantes y estados **Borrador / Publicada / Cerrada**.
3. Portal público de postulaciones con currículum real y folio de confirmación.
4. **Carpeta privada por postulación** con currículum, informe psicolaboral y
   transcripción o notas de entrevista. Descarga autorizada por rol, validación
   de formato/firma, límite de 5 MB y autorización explícita para la
   transcripción.
5. Solicitudes de evaluación con estado **Pendiente / En proceso / Finalizada**,
   vista **Lista / Kanban** y bitácora de trazabilidad.
6. Evaluaciones psicolaborales con resultado, categoría y observaciones.
7. Dashboard con indicadores del proceso y panel de gestión para **jefatura**
   con cinco indicadores (postulaciones, pendientes, entrevistas agendadas, en
   curso y finalizadas), filtros, carga por responsable y casos vencidos.
8. Acceso interno con **Entra ID simulado** y validación de correo corporativo
   `@aquachile.cl` tanto en el login tradicional como en el federado.
9. **Tutorial guiado** dentro de la aplicación, con pasos distintos para
   analista, evaluador y jefatura.
10. Análisis de currículum con **Groq**, explicable y con **revisión humana
    obligatoria**.
11. Notificaciones reales por correo con **Resend**: confirmación al postulante,
    aviso a los analistas, asignación, avance y cierre, con bitácora verificable
    e ID del proveedor.
12. API REST documentada con Swagger y pruebas automatizadas.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Bootstrap 5 |
| Estado | Context API + `useReducer` |
| Backend | Node.js, Express 5 |
| Base de datos | PGlite persistente (local) o PostgreSQL (`DATABASE_URL`) |
| Autenticación | JWT de acceso + refresh rotativo en cookie HttpOnly; Entra ID simulado con dominio `@aquachile.cl` |
| IA | Groq `openai/gpt-oss-120b` |
| Correo | Resend (API REST `https://api.resend.com/emails`) |
| Pruebas | Vitest, Testing Library, Supertest |
| Documentación API | OpenAPI 3 + Swagger UI |
| Despliegue elegido | Local; Docker/Render como alternativa documentada |

## Inicio rápido

Requisitos: Node.js 20+ y npm. No hace falta instalar PostgreSQL.

### Backend

```bash
cd backend
npm install
cp .env.example .env          # define GROQ_API_KEY y RESEND_API_KEY
npm run dev                   # http://localhost:3001
```

Comprobar: `curl http://localhost:3001/api/health`.
Swagger: `http://localhost:3001/api/docs`.

### Frontend

```bash
cd vcm-psicolaboral
npm install
npm run dev                   # http://localhost:5173
```

### Cuentas demo

| Rol | Correo | Contraseña |
|---|---|---|
| Analista | `analista@aquachile.cl` | `AquaChile2026!` |
| Evaluador | `evaluador@aquachile.cl` | `AquaChile2026!` |
| Jefatura | `jefatura@aquachile.cl` | `AquaChile2026!` |

## Recorrido recomendado

1. Entra a `/login` con el analista o usa **Acceder con Entra ID**. Prueba
   primero con un correo externo para ver el rechazo del dominio.
2. Abre el **Tutorial guiado** desde la barra superior y revisa los pasos del
   perfil activo.
3. Revisa el dashboard y crea o edita una oferta.
4. Abre `/postular` en otra pestaña y postula con un PDF real.
5. En **Postulaciones → Ver carpeta**, descarga el CV, sube un informe
   psicolaboral y una transcripción con autorización; comprueba las validaciones
   de formato y tamaño.
6. Abre la solicitud creada, genera el análisis de IA y marca la revisión
   humana.
7. Cambia a la cuenta evaluadora para registrar la evaluación, finalizar el
   proceso y mover tarjetas en **Solicitudes → Kanban**.
8. Abre **Notificaciones** (analista o jefatura), revisa los correos enviados con
   su ID de Resend y envía un correo de prueba.
9. Entra con **Jefatura** y revisa en el dashboard los cinco indicadores, los
   filtros, la carga por responsable y los casos vencidos o atrasados.
10. Cierra sesión y comprueba que el portal público sigue disponible.

## Roles y permisos

| Perfil | Candidatos | Solicitudes | Evaluación | Estado | Ofertas | Carpeta privada | Notificaciones |
|---|---|---|---|---|---|---|---|
| Analista | Crear/editar/eliminar | Crear | Consulta | Consulta | Crear/editar/cerrar | CV, informe y transcripción | Ver y enviar prueba |
| Evaluador | Consulta | Solo asignadas | Editar | Cambiar | Consulta | CV, informe y transcripción de asignados | No |
| Jefatura | Consulta | Consulta | Consulta | Consulta | Consulta | Sin acceso | Ver |

Los tres perfiles ven el **Tutorial guiado**, con contenidos adaptados a sus
tareas. La jefatura consulta el proceso y sus indicadores, pero no descarga
documentos ni modifica registros.

## API y seguridad

- `/api/auth` con login, **`/entra` (Entra ID simulado)**, refresh, logout y
  `/me`. Login y Entra rechazan correos fuera de `@aquachile.cl`.
- `/api/publico` para ofertas y postulaciones con CV.
- `/api/candidatos`, `/api/ofertas`, `/api/solicitudes`,
  `/api/postulaciones`, `/api/dashboard`, `/api/ia`.
- `/api/postulaciones/:id/documentos` y
  `/api/postulaciones/:id/documentos/:tipo` para subir y descargar el informe y
  la transcripción de la carpeta privada.
- `/api/notificaciones` para la bitácora de correos, el estado de Resend y el
  envío de un correo de prueba real.
- Validación con Zod, roles en middleware, `helmet`, CORS restringido y rate
  limit en login/postulaciones.
- CV, informes y transcripciones guardados como `BYTEA` con hash SHA-256,
  validación de firma real y descarga autenticada sin URL pública.
- La transcripción exige autorización registrada y no se descarga sin ella.
- Las API keys de Groq y Resend viven solo en `backend/.env` (ignorado por Git).
- Los correos transaccionales **nunca adjuntan currículums ni informes**: solo
  incluyen datos de seguimiento y un enlace al panel interno.

La especificación completa está en
[`backend/src/docs/openapi.yaml`](backend/src/docs/openapi.yaml).

## Ajustes de experiencia implementados

- Menos espacios vacíos y tarjetas con información útil.
- Filtros unidos en una sola fila con `BarraFiltros`.
- Buscadores que se expanden al enfocar (`BuscadorExpandible`).
- Renombre de “Unidad contratante” a **Departamento** en formularios y
  validaciones.
- Logo AquaChile en la marca y en el botón hamburguesa.
- Zonas vacías completadas con panel de IA, detalle de oferta, tabla de
  postulaciones y estados vacíos informativos.
- **Tablero Kanban de solicitudes** con vista Lista/Kanban, columnas por estado,
  contadores y movimiento por selector o arrastre para el evaluador; analista y
  jefatura lo consultan en modo solo lectura.
- **Panel de gestión para jefatura** en el dashboard: cinco indicadores
  (postulaciones, pendientes, entrevistas agendadas, en curso y finalizadas),
  filtros del proceso, carga activa por responsable y listado de casos vencidos
  o atrasados (entrevista pasada o más de 30 días abiertos).
- **Carpeta privada de postulación** desplegable en **Postulaciones**, con
  currículum, informe psicolaboral y transcripción; carga con validación de
  formato, firma y tamaño, y autorización obligatoria para la transcripción.
- **Entra ID simulado** en el login, con validación de dominio corporativo en
  cliente y servidor.
- **Tutorial guiado** accesible desde la barra superior, con pasos por rol,
  barra de avance, navegación y enlaces directos a cada sección.

## Pruebas y calidad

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

Resultados al cierre:

| Suite | Pruebas | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|
| Frontend | 240 | 94.06% | 85.56% | 95.07% | 95.88% |
| Backend | 103 | 98.36% | 87.41% | 96.73% | 98.85% |

Ambas suites superan el mínimo de **85%** en todas las métricas. El detalle está
en [`docs/PRUEBAS.md`](docs/PRUEBAS.md).

## Estructura del repositorio

```
mvp-aquachile-main/
├── backend/
│   ├── src/
│   │   ├── routes/          # auth, público, candidatos, ofertas, solicitudes...
│   │   ├── services/        # CV, IA Groq, correos Resend, tokens
│   │   ├── middleware/      # auth, validación, errores
│   │   ├── db/              # esquema, seed, PGlite/PostgreSQL
│   │   └── docs/openapi.yaml
│   ├── tests/               # 103 pruebas con PGlite en memoria
│   ├── .env.example
│   └── README.md
├── vcm-psicolaboral/
│   ├── src/
│   │   ├── api/cliente.js   # cliente REST con refresh automático
│   │   ├── components/      # BarraFiltros, CarpetaPrivada, TutorialGuiado, AnalisisIa...
│   │   ├── context/         # AppContext + motorEstado
│   │   ├── pages/           # dashboard, candidatos, ofertas, notificaciones...
│   │   └── assets/          # logo AquaChile
│   └── ...
├── docs/
│   ├── MANUAL_USUARIO.md
│   ├── INTEGRACION.md
│   ├── PRUEBAS.md
│   ├── DESPLIEGUE.md
│   ├── ERS.md
│   ├── RETROALIMENTACION.md
│   ├── CONTRIBUCIONES.md
│   └── evidencias/           # capturas, cobertura y contribuciones
├── Dockerfile
├── render.yaml
└── readme.md
```

## Documentación

- [Manual de usuario](docs/MANUAL_USUARIO.md)
- [Documento de integración](docs/INTEGRACION.md)
- [Informe de pruebas](docs/PRUEBAS.md)
- [Despliegue y justificación local](docs/DESPLIEGUE.md)
- [Especificación de requisitos](docs/ERS.md)
- [Trazabilidad de retroalimentación](docs/RETROALIMENTACION.md)
- [Contribuciones individuales](docs/CONTRIBUCIONES.md)
- [Backend](backend/README.md)

## Despliegue

El despliegue oficial es **local** para evitar cuentas, costos y exposición de
datos personales durante la evaluación. La justificación completa está en
[`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).

Como alternativa se incluyen `Dockerfile`, `.dockerignore` y `render.yaml`. Para
persistir en la nube se debe definir `DATABASE_URL` con un PostgreSQL externo;
sin ella, PGlite usaría un disco efímero.

## Alcance excluido

- **Google Calendar / Google Meet:** se evaluó la integración para agendar
  entrevistas, pero fue **cancelada por decisión del usuario** y no forma parte
  de esta entrega. La entrevista se registra con fecha en la solicitud; no se
  crean eventos ni videollamadas automáticas.
- **Entra ID real:** el flujo es una simulación funcional. No hay registro de
  aplicación en Azure ni validación de tokens de Microsoft; se valida la cuenta
  interna y el dominio corporativo.
- **Firma electrónica de documentos:** la autorización de la transcripción se
  registra como confirmación explícita del usuario, no con firma digital.

## Privacidad

Los datos del repositorio son ficticios. No se deben subir currículums reales,
contraseñas ni claves de API. `backend/.env` y `backend/data/` están excluidos
del control de versiones.

En demostraciones se puede activar `RESEND_TEST_RECIPIENT`: todos los correos
se redirigen a una casilla de prueba y la dirección real se conserva en la
bitácora. Esto permite presentar el flujo completo sin enviar mensajes a
terceros. En producción se deja vacío y se valida el dominio remitente en
Resend.
