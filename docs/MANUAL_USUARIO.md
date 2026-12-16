# Manual de usuario — MVP de Reclutamiento y Evaluación Psicolaboral AquaChile

## 1. Antes de comenzar

La aplicación tiene dos entradas:

- **Portal público:** `http://localhost:5173/postular` — cualquier persona puede
  revisar ofertas y postular con su currículum.
- **Acceso interno:** `http://localhost:5173/login` — solo personal autorizado.

El backend y la base local deben estar encendidos. Si la pantalla indica que no
hay conexión, revisa que `backend` esté ejecutándose en el puerto 3001.

### Cuentas demo

| Rol | Correo | Contraseña | Puede hacer |
|---|---|---|---|
| Analista de Reclutamiento | `analista@aquachile.cl` | `AquaChile2026!` | Candidatos, ofertas, solicitudes, carpeta privada y revisión de IA |
| Profesional Evaluador | `evaluador@aquachile.cl` | `AquaChile2026!` | Ver sus solicitudes, evaluar y gestionar la carpeta privada de sus asignados |
| Jefatura | `jefatura@aquachile.cl` | `AquaChile2026!` | Consultar dashboard, indicadores, ofertas y solicitudes (sin documentos) |

Todas las cuentas usan el dominio corporativo `@aquachile.cl`. Un correo de otro
dominio es rechazado, tanto en el login tradicional como en Entra ID.

## 2. Iniciar y cerrar sesión

### Login con contraseña

1. Abre `/login` o usa **Acceso equipo** desde el portal.
2. Ingresa tu correo institucional y contraseña.
3. Pulsa **Ingresar**.
4. La sesión se mantiene al recargar la página durante 7 días. El access token
   se renueva automáticamente.
5. Para salir, usa **Cerrar sesión** en la barra superior. La cookie de refresh
   se revoca en el servidor.

### Acceso con Entra ID (simulado)

La pantalla de login incluye el bloque **Acceso con Entra ID (simulado)**, que
representa el inicio de sesión federado con Microsoft Entra ID sin depender de
una cuenta real de Azure.

1. Escribe un correo corporativo activo, por ejemplo
   `analista@aquachile.cl`.
2. Pulsa **Acceder con Entra ID**.
3. Si el dominio es distinto de `@aquachile.cl`, la interfaz muestra el rechazo
   antes de llamar al servidor. El backend vuelve a validar el dominio.
4. Si la cuenta no existe o está deshabilitada, verás un mensaje de error.
5. Si la cuenta es válida, se emite la misma sesión JWT que el login con
   contraseña y se abre el dashboard.

Este flujo es una **simulación funcional**: valida identidad corporativa y
dominio, pero no hay registro de aplicación en Azure ni tokens de Microsoft.

Si ves “Credenciales incorrectas”, revisa el correo y la contraseña. Tras varios
intentos fallidos el servidor aplica un límite temporal.

## 3. Dashboard

Muestra:

- cantidad de candidatos, solicitudes y ofertas;
- tiempo medio entre solicitud e informe;
- porcentaje de evaluaciones recomendadas;
- solicitudes por estado y ofertas por estado;
- últimas solicitudes y postulaciones del portal;
- un bloque de foco distinto según el rol.

Con el perfil **Jefatura** el dashboard muestra además el **Control de gestión
de la jefatura**, con:

- cinco indicadores del proceso: **Postulaciones**, **Pendientes**,
  **Entrevistas agendadas**, **En curso** y **Finalizadas**;
- filtros por texto, estado, familia, responsable y rango de fechas;
- tabla de **carga por responsable** (casos activos, pendientes, en proceso y
  finalizados, con barra de distribución);
- lista de **casos vencidos o atrasados**: toda solicitud no finalizada cuya
  entrevista ya pasó o que lleva más de 30 días abierta, indicando el motivo;
- indicadores de casos activos y vencidos, con botón para limpiar filtros.

Los cinco indicadores respetan los filtros aplicados. **Postulaciones** muestra
el total recibido desde el portal público.

El aviso superior indica si estás en **backend local conectado** o en **modo
demostración**. En modo conectado los cambios se guardan y persisten.

## 4. Candidatos

### Listar y buscar

- **Buscar candidato:** se expande al enfocar y filtra por nombre, cargo o
  correo.
- **Familia de cargo** y **Origen:** filtros en la misma fila.
- **Limpiar filtros** restablece la vista.

### Crear un candidato (Analista)

1. Pulsa **Registrar candidato**.
2. Completa nombre, correo, teléfono, fecha de postulación, cargo, familia,
   origen, ubicación y **Departamento**.
3. Marca **Requiere contacto de referencia** si corresponde.
4. Pulsa **Registrar candidato**.

El correo debe ser único y la fecha no puede ser futura.

### Editar o consultar

- Analista: puede editar y eliminar (con confirmación).
- Evaluador y Jefatura: ven la ficha en **solo lectura**.

## 5. Ofertas laborales

### Crear una oferta (Analista)

1. Entra a **Ofertas → Publicar oferta**.
2. Completa:
   - cargo, familia, **Departamento**, ubicación y modalidad;
   - cantidad de vacantes y profesional responsable;
   - descripción, funciones, requisitos, beneficios y sueldo o rango;
   - fechas de publicación y cierre;
   - estado: **Borrador**, **Publicada** o **Cerrada**.
3. Pulsa **Publicar oferta**.

Las ofertas **Publicadas** y vigentes aparecen automáticamente en el portal
público. Un **Borrador** no se muestra. Una oferta **Cerrada** deja de recibir
postulaciones, pero conserva su historial y postulaciones.

### Listar y filtrar

Los filtros de texto, familia y estado están en una sola fila. El buscador se
expande al enfocar. Desde cada tarjeta puedes editar, cerrar o volver a publicar
según el estado.

### Eliminar

Solo se puede eliminar una oferta **sin postulaciones**. Si ya tiene
postulaciones, ciérrala en lugar de eliminarla.

## 6. Portal público y postulación

1. Abre `/postular`.
2. Filtra por texto o familia.
3. Pulsa **Postular a esta oferta**.
4. Completa nombre, correo y teléfono.
5. Adjunta el currículum en **PDF, DOC o DOCX** (máximo 5 MB). El archivo se
   valida por contenido, no solo por extensión.
6. Autoriza el tratamiento de datos.
7. Pulsa **Enviar postulación**.

Al finalizar verás:

- **Número de folio** de la postulación (por ejemplo `AQ-2026-B8F186`).
- **Carpeta de currículum** asignada (por ejemplo
  `CV-2026-000001-PRUEBA-SMOKE-CV`).
- Confirmación de que el equipo revisará los antecedentes.

Si el correo ya postuló a la misma oferta, el sistema lo informa y evita
duplicados. Si la oferta cerró, no permite postular.

## 7. Postulaciones y carpeta privada

La sección **Postulaciones** (Analista y Evaluador) muestra:

- folio, postulante, oferta y departamento;
- carpeta privada y fecha;
- estado de la postulación y existencia de informe/transcripción;
- botón **Ver carpeta** para desplegar el panel de documentos.

### Contenido de la carpeta

Cada postulación puede contener:

| Documento | Formatos | Límite | Requisito |
|---|---|---|---|
| Currículum (CV) | PDF, DOC, DOCX | 5 MB | Se recibe en la postulación pública |
| Informe psicolaboral | PDF, DOC, DOCX | 5 MB | Firma real válida |
| Transcripción o notas de entrevista | PDF, DOC, DOCX, TXT | 5 MB | Autorización explícita |

### Subir el informe psicolaboral

1. Pulsa **Ver carpeta** en la fila de la postulación.
2. En la tarjeta **Informe psicolaboral**, selecciona el archivo.
3. Pulsa **Subir informe**.
4. Si el formato, la firma o el tamaño no son válidos, verás el error y el
   archivo no se guarda. Si ya existía un informe, se reemplaza.

### Subir la transcripción o notas de entrevista

1. Selecciona el archivo en **Transcripción / notas de entrevista**.
2. Marca la casilla **Cuento con autorización del candidato para usar la
   transcripción de la entrevista**.
3. Pulsa **Subir transcripción**.

La autorización es obligatoria: sin ella la interfaz y el backend rechazan la
carga. Una transcripción sin autorización registrada tampoco se puede descargar.
El panel muestra la etiqueta **Autorización registrada** o **Sin autorización**.

### Descargar documentos

- **Descargar CV**, **Descargar informe** y **Descargar transcripción** exigen
  sesión y permisos.
- El evaluador solo accede a postulaciones de candidatos con una solicitud
  asignada a su nombre.
- **Jefatura no descarga documentos.**
- Los archivos se entregan como adjunto, con `Cache-Control: private, no-store`,
  y no tienen URL pública.

Al registrar una postulación, el portal envía automáticamente una confirmación
al postulante y un aviso a los analistas (ver sección 14).

## 8. Solicitudes de evaluación

### Crear (Analista)

1. **Solicitudes → Nueva solicitud**.
2. Elige un candidato sin solicitud activa.
3. Selecciona responsable, prioridad, fecha de solicitud, fecha de entrevista
   opcional y observaciones.
4. Pulsa **Crear solicitud**.

La solicitud nace en estado **Pendiente** y registra la primera entrada de la
bitácora.

### Bandeja

- El analista y la jefatura ven todas las solicitudes.
- El evaluador ve solo las asignadas a su nombre.
- Filtros: texto, estado, familia, responsable y rango de fechas.
- El contador indica cuántas solicitudes coinciden.

### Tablero Kanban

En **Solicitudes** puedes alternar entre **Lista** y **Kanban** con los botones
de la esquina superior derecha. El tablero muestra tres columnas —Pendiente, En
proceso y Finalizada— con el contador de cada etapa.

- **Evaluador:** puede mover una tarjeta a otra columna arrastrándola o usando
  el selector **Mover** de cada tarjeta. El cambio queda registrado en la
  bitácora y se persiste en el backend.
- **Analista y jefatura:** consultan el tablero en modo solo lectura, sin
  controles para mover tarjetas.
- Cada tarjeta muestra candidato, cargo, responsable, prioridad y fecha de
  entrevista, y enlaza al detalle de la solicitud.

### Detalle

Incluye datos del candidato, oferta asociada, prioridad, fechas, evaluación,
currículum, bitácora y el panel de IA. El evaluador asignado puede evaluar y
cambiar el estado (también desde el Kanban); el analista y la jefatura
consultan sin modificar.

## 9. Evaluación psicolaboral

1. Abre una solicitud asignada.
2. Completa fecha de evaluación, resultado y categoría.
3. Escribe observaciones (mínimo 10 caracteres; mínimo 20 si el resultado es
   negativo).
4. Usa **Guardar borrador** para mantener la solicitud en proceso o
   **Guardar y finalizar** para cerrarla.

La bitácora registra cada cambio con fecha y responsable. Una evaluación
guardada puede corregirse mientras la solicitud siga abierta.

## 10. Apoyo de IA sobre el currículum

El panel **Apoyo de IA sobre el currículum** aparece en el detalle de la
solicitud cuando existe un CV asociado.

1. Pulsa **Analizar CV con IA**.
2. Espera el resultado. Verás puntaje orientativo, resumen, formación,
   experiencia, cumplimiento de requisitos, preguntas sugeridas, datos
   faltantes y limitaciones.
3. Revisa críticamente el contenido.
4. Pulsa **Marcar revisión humana** cuando hayas validado el análisis.

Consideraciones:

- El análisis **no decide la contratación**.
- Puede equivocarse o no encontrar información.
- Si el proveedor no está configurado, el botón aparece deshabilitado y se
  indica cómo habilitarlo.
- La revisión humana queda registrada con nombre y fecha.

## 11. Estados y significados

| Estado | Significado |
|---|---|
| Borrador (oferta) | Visible solo para el equipo; no se publica |
| Publicada (oferta) | Visible en el portal mientras esté vigente |
| Cerrada (oferta) | No recibe nuevas postulaciones |
| Pendiente (solicitud) | Recibida, sin evaluación iniciada |
| En proceso (solicitud) | Evaluación en curso |
| Finalizada (solicitud) | Evaluación e informe cerrados |
| Recibida (postulación) | Postulación registrada desde el portal |

## 12. Privacidad y buenas prácticas

- Usa datos ficticios en demostraciones.
- No compartas tu contraseña ni la API key.
- Descarga currículums, informes y transcripciones solo cuando sea necesario
  para el proceso.
- No compartas transcripciones ni informes fuera del equipo autorizado.
- Cierra sesión al terminar en un equipo compartido.
- Recuerda que el análisis de IA es una ayuda, no un veredicto.

Los documentos de la carpeta privada se almacenan en la base local y no se
adjuntan a los correos transaccionales.

## 13. Problemas frecuentes

| Síntoma | Solución |
|---|---|
| “No hay conexión” o pantalla vacía | Verifica `backend`: `npm run dev` en el puerto 3001 |
| La sesión no se recupera | Revisa que el navegador acepte cookies de `localhost` |
| El botón de IA está deshabilitado | Configura `GROQ_API_KEY` en `backend/.env` y reinicia |
| No llegan correos | Revisa `RESEND_API_KEY`, el remitente validado y la pantalla **Notificaciones** |
| Un correo aparece como **omitido** | Falta la API key, las notificaciones están deshabilitadas o no hay destinatario |
| Un correo aparece con **error** | Revisa el detalle de Resend (dominio, cuota, destinatario inválido) |
| “Sin permisos” | La cuenta no tiene el rol o la solicitud no está asignada |
| No puedo eliminar una oferta | Tiene postulaciones: ciérrala en su lugar |
| El CV no se adjunta | Usa PDF/DOC/DOCX real, menor a 5 MB |
| No puedo acceder con mi correo | Usa una cuenta `@aquachile.cl`; otros dominios se rechazan |
| Entra ID indica que no hay cuenta activa | El correo debe existir en las cuentas internas y estar habilitado |
| No puedo subir el informe | Usa PDF/DOC/DOCX con firma válida y menos de 5 MB |
| No puedo subir la transcripción | Marca la autorización y usa PDF/DOC/DOCX/TXT de hasta 5 MB |
| No puedo descargar la transcripción | No tiene autorización registrada o no tienes acceso a la postulación |
| No encuentro cómo agendar la entrevista | La integración con Google Calendar/Meet está fuera de alcance; registra la fecha en la solicitud |
| Los datos volvieron al inicio | Se eliminó `backend/data/aquachile` o se está en modo demo |

## 14. Notificaciones por correo (Resend)

La plataforma envía correos reales con Resend. No es necesario activar nada
desde la interfaz: los envíos se disparan con el flujo de reclutamiento.

| Acción | Correo que se envía |
|---|---|
| Postular desde el portal | Confirmación con folio, cargo y fecha al postulante; aviso de nueva postulación a los analistas |
| Crear o reasignar una solicitud | Aviso al responsable asignado con prioridad, estado y fecha de entrevista |
| Cambiar el estado de una solicitud | Aviso al candidato con el nuevo estado |
| Guardar la evaluación con **Finalizar** | Correo de cierre al candidato, sin resultados psicolaborales |

Pantalla **Notificaciones** (Analista y Jefatura):

1. Muestra la bitácora con fecha, tipo, destinatario, asunto, estado y el ID
   que entrega Resend.
2. Permite filtrar por tipo y estado y actualizar la lista.
3. El analista puede pulsar **Enviar correo de prueba**; si deja el destinatario
   vacío se usa la casilla configurada en el backend. Si Resend acepta el
   envío, verás el ID y el registro aparecerá como **enviado**.
4. Los estados posibles son **enviado**, **error** (con el detalle del
   proveedor) y **omitido** (falta API key, notificaciones deshabilitadas o sin
   destinatario).

Consideraciones:

- Los correos **no incluyen currículums ni informes psicolaborales adjuntos**.
- Si el backend está en modo demostración (`RESEND_TEST_RECIPIENT`), todos los
  correos se redirigen a esa casilla, pero se conserva el destinatario real en
  la bitácora.
- Un error de correo nunca cancela la postulación, asignación o evaluación.
- La configuración (`RESEND_API_KEY`, remitente y casilla de prueba) vive solo
  en `backend/.env` y no debe compartirse ni subirse al repositorio.

## 15. Tutorial guiado

La barra superior incluye el botón **Tutorial guiado**. Al pulsarlo se abre una
ventana con pasos adaptados al perfil activo:

- **Analista:** dashboard, candidatos/ofertas, solicitudes, carpeta privada y
  notificaciones.
- **Evaluador:** bandeja asignada, registro de evaluación, carpeta privada y
  protección de antecedentes.
- **Jefatura:** supervisión, filtros y carga, casos vencidos y auditoría de
  notificaciones.

Cada paso muestra ícono, título, explicación y, cuando corresponde, un enlace
directo a la sección. Usa **Siguiente**, **Anterior** y **Finalizar**; también
puedes cerrar con la X o la tecla `Esc`. El tutorial es solo informativo y no
modifica datos.

## 16. Detener la aplicación

En cada terminal, pulsa `Ctrl+C`. Los datos quedan en
`backend/data/aquachile`. Para reiniciar la demo desde cero, detén el backend y
elimina esa carpeta.

## 17. Capturas de referencia

Las imágenes están en [`docs/evidencias/`](evidencias):

- `login-entra-escritorio.png`: login con el bloque de Entra ID simulado.
- `dashboard-analista-escritorio.png`: dashboard del analista.
- `tutorial-analista-escritorio.png`: tutorial guiado por pasos.
- `carpeta-privada-escritorio.png`: carpeta con CV, informe y transcripción
  autorizada.
- `dashboard-jefatura-escritorio.png`: cinco indicadores y panel de gestión de
  jefatura.
- Capturas anteriores de candidatos, ofertas, solicitudes y dashboard en
  escritorio, tablet y móvil.

## 18. Alcance excluido

- **Google Calendar / Google Meet:** la integración fue cancelada por decisión
  del usuario. Las entrevistas se registran con fecha en la solicitud, sin crear
  eventos ni videollamadas.
- **Entra ID real:** el acceso es una simulación funcional, sin registro de
  aplicación en Azure.
- **Firma electrónica:** la autorización de la transcripción es una confirmación
  explícita, no una firma digital certificada.
