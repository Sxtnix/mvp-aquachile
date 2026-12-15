import { config } from "../config.js";

const PROVEEDOR = "Resend";
const MAX_ERROR = 600;
const TIEMPO_LIMITE_MS = 15000;
const URL_PANEL = process.env.PANEL_URL || "http://localhost:5173";

export const ETIQUETAS_CORREO = {
  postulacion_recibida: "Confirmación al postulante",
  nueva_postulacion: "Aviso de nueva postulación",
  asignacion: "Asignación de solicitud",
  cambio_estado: "Avance del proceso",
  finalizacion: "Cierre del proceso",
  prueba: "Correo de prueba",
};

function escapar(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatearFecha(iso) {
  if (!iso) return "";
  const fecha = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return String(iso);
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(fecha);
}

/**
 * Construye la versión HTML y texto plano de un correo transaccional.
 * No se adjuntan archivos: los currículums y documentos psicolaborales
 * permanecen en la carpeta privada del sistema.
 */
function maquetar({
  titulo,
  saludo,
  parrafos = [],
  datos = [],
  nota = "",
  cierre = "Equipo de Reclutamiento y Selección · AquaChile",
}) {
  const filas = datos
    .filter(
      ([, valor]) => valor !== undefined && valor !== null && valor !== "",
    )
    .map(
      ([etiqueta, valor]) => `
              <tr>
                <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;width:42%;">${escapar(etiqueta)}</td>
                <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:600;">${escapar(valor)}</td>
              </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapar(titulo)}</title>
  </head>
  <body style="margin:0;padding:0;background:#eef4f8;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef4f8;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #d7e3ec;">
            <tr>
              <td style="background:#073b6f;padding:20px 26px;">
                <p style="margin:0;color:#7dd3fc;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;">AquaChile</p>
                <p style="margin:4px 0 0;color:#ffffff;font-size:17px;font-weight:bold;">Reclutamiento y Selección</p>
              </td>
            </tr>
            <tr>
              <td style="padding:26px;">
                <h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;color:#073b6f;">${escapar(titulo)}</h1>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">${escapar(saludo)}</p>
                ${parrafos
                  .map(
                    (texto) =>
                      `<p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334155;">${escapar(texto)}</p>`,
                  )
                  .join("")}
                ${
                  filas
                    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;border:1px solid #e2e8f0;border-radius:10px;border-collapse:separate;overflow:hidden;">${filas}</table>`
                    : ""
                }
                ${
                  nota
                    ? `<div style="margin:16px 0;padding:12px 14px;background:#f0f9ff;border-left:3px solid #0ea5e9;border-radius:6px;color:#0c4a6e;font-size:12.5px;line-height:1.55;">${escapar(nota)}</div>`
                    : ""
                }
                <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#334155;">${escapar(cierre)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 26px;background:#f8fafc;border-top:1px solid #e2e8f0;">
                <p style="margin:0 0 4px;font-size:11px;line-height:1.5;color:#64748b;">Correo automático generado por la plataforma de reclutamiento. No respondas a este mensaje.</p>
                <p style="margin:0;font-size:11px;line-height:1.5;color:#64748b;">Por seguridad, este correo no incluye currículums ni informes confidenciales adjuntos. Los antecedentes se revisan en la carpeta privada del sistema.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const texto = [
    "AQUACHILE · RECLUTAMIENTO Y SELECCIÓN",
    "",
    titulo,
    "",
    saludo,
    "",
    ...parrafos,
    "",
    ...datos
      .filter(
        ([, valor]) => valor !== undefined && valor !== null && valor !== "",
      )
      .map(([etiqueta, valor]) => `${etiqueta}: ${valor}`),
    nota ? `\n${nota}` : "",
    "",
    cierre,
    "",
    "Correo automático. No incluye currículums ni informes confidenciales adjuntos.",
  ].join("\n");

  return { html, texto };
}

export const PLANTILLAS = {
  postulacion_recibida(variables) {
    return {
      asunto: `Recibimos tu postulación a ${variables.cargo} · Folio ${variables.folio}`,
      ...maquetar({
        titulo: "Recibimos tu postulación",
        saludo: `Hola ${variables.nombre}:`,
        parrafos: [
          `Gracias por postular a ${variables.cargo} en AquaChile. Tus antecedentes quedaron registrados correctamente y serán revisados por el equipo de Reclutamiento y Selección.`,
          "Conserva tu folio: lo necesitarás para consultar el estado del proceso en el portal de empleo.",
        ],
        datos: [
          ["Folio", variables.folio],
          ["Cargo", variables.cargo],
          ["Departamento", variables.departamento],
          ["Ubicación", variables.ubicacion],
          ["Fecha de postulación", formatearFecha(variables.fecha)],
        ],
        nota: "Por seguridad no adjuntamos tu currículum. El archivo queda almacenado en la carpeta privada de tu postulación.",
      }),
    };
  },

  nueva_postulacion(variables) {
    return {
      asunto: `Nueva postulación: ${variables.nombre} · ${variables.cargo}`,
      ...maquetar({
        titulo: "Nueva postulación recibida",
        saludo: "Hola equipo de Reclutamiento:",
        parrafos: [
          `${variables.nombre} postuló al cargo ${variables.cargo} desde el portal público. La solicitud quedó en estado Pendiente y requiere revisión y asignación.`,
        ],
        datos: [
          ["Folio", variables.folio],
          ["Candidato", variables.nombre],
          ["Correo", variables.correo],
          ["Teléfono", variables.telefono],
          ["Cargo", variables.cargo],
          ["Departamento", variables.departamento],
          ["Carpeta privada", variables.carpeta],
          ["Fecha", formatearFecha(variables.fecha)],
        ],
        nota: `Revisa el currículum y gestiona la solicitud en el panel interno: ${URL_PANEL}. El archivo no se adjunta a este correo.`,
      }),
    };
  },

  asignacion(variables) {
    return {
      asunto: `Solicitud asignada: ${variables.candidato} · ${variables.cargo}`,
      ...maquetar({
        titulo: "Tienes una nueva solicitud asignada",
        saludo: `Hola ${variables.responsable}:`,
        parrafos: [
          `${variables.asignadoPor} te asignó la evaluación de ${variables.candidato} para el cargo ${variables.cargo}.`,
          "Ingresa al panel para revisar los antecedentes, el currículum en la carpeta privada y registrar el avance del proceso.",
        ],
        datos: [
          ["Solicitud", `N.º ${variables.solicitudId}`],
          ["Candidato", variables.candidato],
          ["Cargo", variables.cargo],
          ["Prioridad", variables.prioridad],
          ["Estado", variables.estado],
          ["Fecha de entrevista", formatearFecha(variables.fechaEntrevista)],
        ],
        nota: `Panel interno: ${URL_PANEL}`,
      }),
    };
  },

  cambio_estado(variables) {
    return {
      asunto: `Actualización de tu proceso: ${variables.cargo}`,
      ...maquetar({
        titulo: "Tu proceso avanzó de etapa",
        saludo: `Hola ${variables.nombre}:`,
        parrafos: [
          `Te informamos que tu proceso para el cargo ${variables.cargo} cambió al estado "${variables.estado}".`,
          variables.estado === "En proceso"
            ? "El equipo de Reclutamiento y Selección se encuentra revisando tus antecedentes y te contactará si necesita coordinar una entrevista."
            : "Puedes consultar el detalle con tu folio en el portal de empleo. Si tienes dudas, contacta al equipo de Reclutamiento y Selección.",
        ],
        datos: [
          ["Cargo", variables.cargo],
          ["Nuevo estado", variables.estado],
          ["Actualizado por", variables.cambiadoPor],
          ["Fecha", formatearFecha(variables.fecha)],
        ],
        nota: "Este aviso no contiene resultados psicolaborales ni documentos confidenciales.",
      }),
    };
  },

  finalizacion(variables) {
    return {
      asunto: `Proceso finalizado: ${variables.cargo}`,
      ...maquetar({
        titulo: "Tu proceso de selección finalizó",
        saludo: `Hola ${variables.nombre}:`,
        parrafos: [
          `El proceso de selección para el cargo ${variables.cargo} fue finalizado. Agradecemos el tiempo dedicado a postular a AquaChile.`,
          "La retroalimentación detallada del proceso será entregada por la persona responsable de Reclutamiento y Selección. Por confidencialidad, este correo no incluye resultados ni informes psicolaborales.",
        ],
        datos: [
          ["Cargo", variables.cargo],
          ["Estado", "Finalizada"],
          ["Fecha de cierre", formatearFecha(variables.fecha)],
        ],
        nota: "Si postulaste a otras vacantes, esos procesos continúan vigentes de forma independiente.",
      }),
    };
  },

  prueba(variables) {
    return {
      asunto: "Correo de prueba · AquaChile Reclutamiento",
      ...maquetar({
        titulo: "La integración de correo funciona",
        saludo: `Hola ${variables.nombre}:`,
        parrafos: [
          "Este es un correo de prueba enviado desde la plataforma de reclutamiento de AquaChile a través de Resend.",
          "Si lo recibiste, la configuración de notificaciones está operativa y los envíos reales quedarán registrados en la bitácora de correos.",
        ],
        datos: [
          ["Proveedor", PROVEEDOR],
          ["Remitente", config.resendFrom],
          ["Fecha", formatearFecha(variables.fecha)],
          ["Entorno", config.env],
        ],
        nota: "Correo generado solo con fines de verificación técnica.",
      }),
    };
  },
};

function componer(tipo, variables) {
  const plantilla = PLANTILLAS[tipo];
  if (!plantilla) throw new Error(`Plantilla de correo desconocida: ${tipo}`);
  return plantilla(variables);
}

function recortarError(valor) {
  const texto = String(valor || "Error desconocido al enviar el correo.");
  return texto.length > MAX_ERROR ? `${texto.slice(0, MAX_ERROR)}…` : texto;
}

async function guardarRegistro(db, registro) {
  try {
    const { rows } = await db.query(
      `INSERT INTO correos
        (tipo, destinatario, destinatario_original, asunto, estado, proveedor,
         proveedor_id, solicitud_id, postulacion_id, error, enviado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        registro.tipo,
        registro.destinatario,
        registro.destinatarioOriginal,
        registro.asunto,
        registro.estado,
        PROVEEDOR,
        registro.proveedorId,
        registro.solicitudId,
        registro.postulacionId,
        registro.error,
        registro.enviadoPor,
      ],
    );
    return rows[0];
  } catch (error) {
    console.error(
      `[correos] No fue posible registrar el envío ${registro.tipo}: ${error.message}`,
    );
    return null;
  }
}

/**
 * Envía un correo transaccional y registra siempre el resultado en la tabla
 * `correos`. Nunca lanza excepciones: un fallo de correo no debe interrumpir
 * una postulación ni una evaluación.
 */
export async function enviarCorreo({
  db,
  tipo,
  para,
  variables = {},
  solicitudId = null,
  postulacionId = null,
  enviadoPor = "Sistema",
}) {
  const { asunto, html, texto } = componer(tipo, variables);
  const destinatarioOriginal = String(para || "").trim();
  const destinatario = String(
    config.resendTestRecipient || destinatarioOriginal,
  ).trim();

  let estado = "omitido";
  let proveedorId = null;
  let error = null;

  if (!config.correosHabilitados) {
    error = "Las notificaciones por correo están deshabilitadas (CORREOS_HABILITADOS=false).";
  } else if (!destinatario) {
    error = "No se encontró un destinatario de correo para esta notificación.";
  } else if (!config.resendApiKey) {
    error = "RESEND_API_KEY no está configurada.";
  } else if (config.env === "test" && !config.resendApiKey.startsWith("test")) {
    // Protección adicional: las pruebas nunca deben enviar correos reales.
    error = "Envío real bloqueado en el entorno de pruebas.";
  } else {
    const controlador = new AbortController();
    const temporizador = setTimeout(
      () => controlador.abort(),
      TIEMPO_LIMITE_MS,
    );
    try {
      const respuesta = await fetch(config.resendUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: config.resendFrom,
          to: [destinatario],
          subject: asunto,
          html,
          text: texto,
        }),
        signal: controlador.signal,
      });
      const cuerpo = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        estado = "error";
        error = recortarError(
          cuerpo.message ||
            cuerpo.error ||
            `Resend respondió HTTP ${respuesta.status}.`,
        );
      } else {
        estado = "enviado";
        proveedorId = cuerpo.id || null;
      }
    } catch (excepcion) {
      estado = "error";
      error = recortarError(excepcion.message);
    } finally {
      clearTimeout(temporizador);
    }
  }

  const fila = await guardarRegistro(db, {
    tipo,
    destinatario,
    destinatarioOriginal: destinatarioOriginal || destinatario,
    asunto,
    estado,
    proveedorId,
    solicitudId,
    postulacionId,
    error,
    enviadoPor,
  });

  return (
    fila || {
      tipo,
      destinatario,
      destinatario_original: destinatarioOriginal,
      asunto,
      estado,
      proveedor: PROVEEDOR,
      proveedor_id: proveedorId,
      solicitud_id: solicitudId,
      postulacion_id: postulacionId,
      error,
      enviado_por: enviadoPor,
    }
  );
}

export async function notificarPostulacionPublica(
  db,
  { candidato, oferta, postulacion, solicitud, carpeta },
) {
  const resultados = [];
  resultados.push(
    await enviarCorreo({
      db,
      tipo: "postulacion_recibida",
      para: candidato.correo,
      solicitudId: solicitud.id,
      postulacionId: postulacion.id,
      enviadoPor: "Portal público",
      variables: {
        nombre: candidato.nombre,
        folio: postulacion.folio,
        cargo: oferta.cargo,
        departamento: oferta.departamento,
        ubicacion: oferta.ubicacion,
        fecha: postulacion.fecha,
      },
    }),
  );

  const { rows: analistas } = await db.query(
    "SELECT email FROM usuarios WHERE rol = 'ANALISTA' AND activo = TRUE ORDER BY id",
  );
  const destinatarios = [
    ...new Set(analistas.map((fila) => fila.email).filter(Boolean)),
  ];
  for (const correo of destinatarios) {
    resultados.push(
      await enviarCorreo({
        db,
        tipo: "nueva_postulacion",
        para: correo,
        solicitudId: solicitud.id,
        postulacionId: postulacion.id,
        enviadoPor: "Portal público",
        variables: {
          nombre: candidato.nombre,
          folio: postulacion.folio,
          correo: candidato.correo,
          telefono: candidato.telefono,
          cargo: oferta.cargo,
          departamento: oferta.departamento,
          carpeta,
          fecha: postulacion.fecha,
        },
      }),
    );
  }
  return resultados;
}

export async function notificarAsignacion(
  db,
  { solicitud, responsable, asignadoPor },
) {
  if (!responsable) return [];
  const { rows } = await db.query(
    "SELECT email FROM usuarios WHERE nombre = $1 AND activo = TRUE LIMIT 1",
    [responsable],
  );
  return [
    await enviarCorreo({
      db,
      tipo: "asignacion",
      para: rows[0]?.email || "",
      solicitudId: solicitud.id,
      enviadoPor: asignadoPor,
      variables: {
        responsable,
        asignadoPor,
        candidato: solicitud.candidato_nombre,
        cargo: solicitud.cargo,
        prioridad: solicitud.prioridad,
        estado: solicitud.estado,
        fechaEntrevista: solicitud.fecha_entrevista,
        solicitudId: solicitud.id,
      },
    }),
  ];
}

export async function notificarCambioEstado(
  db,
  { solicitud, estadoAnterior, cambiadoPor },
) {
  if (solicitud.estado === estadoAnterior) return [];
  return [
    await enviarCorreo({
      db,
      tipo: "cambio_estado",
      para: solicitud.candidato_correo,
      solicitudId: solicitud.id,
      enviadoPor: cambiadoPor,
      variables: {
        nombre: solicitud.candidato_nombre,
        cargo: solicitud.cargo,
        estado: solicitud.estado,
        cambiadoPor,
        fecha: new Date().toISOString().slice(0, 10),
      },
    }),
  ];
}

export async function notificarFinalizacion(
  db,
  { solicitud, evaluacion, finalizadoPor },
) {
  return [
    await enviarCorreo({
      db,
      tipo: "finalizacion",
      para: solicitud.candidato_correo,
      solicitudId: solicitud.id,
      enviadoPor: finalizadoPor,
      variables: {
        nombre: solicitud.candidato_nombre,
        cargo: solicitud.cargo,
        fecha: evaluacion?.fecha_evaluacion,
      },
    }),
  ];
}

export async function enviarCorreoPrueba(db, { para, usuario }) {
  const destinatario =
    para || config.resendTestRecipient || (usuario && usuario.email) || "";
  return enviarCorreo({
    db,
    tipo: "prueba",
    para: destinatario,
    enviadoPor: usuario?.nombre || "Sistema",
    variables: {
      nombre: usuario?.nombre || "equipo de Reclutamiento",
      fecha: new Date().toISOString().slice(0, 10),
    },
  });
}

export async function listarCorreos(
  db,
  { limite = 50, tipo = "", estado = "", q = "" } = {},
) {
  const filtros = [];
  const valores = [];
  if (tipo) {
    valores.push(tipo);
    filtros.push(`tipo = $${valores.length}`);
  }
  if (estado) {
    valores.push(estado);
    filtros.push(`estado = $${valores.length}`);
  }
  if (q) {
    valores.push(`%${q}%`);
    filtros.push(
      `(destinatario ILIKE $${valores.length} OR destinatario_original ILIKE $${valores.length} OR asunto ILIKE $${valores.length})`,
    );
  }
  const where = filtros.length ? `WHERE ${filtros.join(" AND ")}` : "";
  valores.push(limite);
  const { rows } = await db.query(
    `SELECT * FROM correos ${where} ORDER BY id DESC LIMIT $${valores.length}`,
    valores,
  );
  return rows;
}

export function aCorreo(fila) {
  if (!fila) return null;
  return {
    id: fila.id,
    tipo: fila.tipo,
    etiqueta: ETIQUETAS_CORREO[fila.tipo] || fila.tipo,
    destinatario: fila.destinatario,
    destinatarioOriginal: fila.destinatario_original,
    asunto: fila.asunto,
    estado: fila.estado,
    proveedor: fila.proveedor,
    proveedorId: fila.proveedor_id,
    solicitudId: fila.solicitud_id,
    postulacionId: fila.postulacion_id,
    error: fila.error,
    enviadoPor: fila.enviado_por,
    creadoEn: fila.creado_en,
  };
}

export function estadoCorreos() {
  return {
    proveedor: PROVEEDOR,
    configurado: Boolean(config.resendApiKey),
    habilitado: config.correosHabilitados,
    remitente: config.resendFrom,
    modoPrueba: Boolean(config.resendTestRecipient),
    destinatarioPrueba: config.resendTestRecipient || null,
  };
}
