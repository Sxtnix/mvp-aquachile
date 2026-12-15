import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../src/config.js";
import {
  PLANTILLAS,
  aCorreo,
  enviarCorreo,
  enviarCorreoPrueba,
  listarCorreos,
  notificarAsignacion,
  notificarCambioEstado,
} from "../src/services/correos.js";

const VARIABLES = {
  nombre: "Ana Pérez",
  candidato: "Ana Pérez",
  cargo: "Analista de Calidad",
  folio: "AQ-2026-ABC123",
  departamento: "",
  ubicacion: "Oficina Central",
  fecha: "2026-12-15",
  correo: "ana@correo.cl",
  telefono: "",
  carpeta: "CV-2026-000001-ANA-PEREZ",
  responsable: "Valeria Ospina",
  asignadoPor: "Camila Reyes",
  prioridad: "Alta",
  estado: "Pendiente",
  fechaEntrevista: "",
  solicitudId: 7,
  cambiadoPor: "Camila Reyes",
};

function dbFalso(query = vi.fn(async () => ({ rows: [] }))) {
  return { query };
}

beforeEach(() => {
  config.resendApiKey = "test-resend-key";
  config.resendTestRecipient = "";
  config.correosHabilitados = true;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ id: "em_unitario" }),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  config.resendApiKey = "";
  config.resendTestRecipient = "";
  config.correosHabilitados = true;
});

describe("plantillas de correo", () => {
  it("genera todos los tipos con datos completos y con campos vacíos", () => {
    for (const tipo of Object.keys(PLANTILLAS)) {
      const completo = PLANTILLAS[tipo]({
        ...VARIABLES,
        estado: "En proceso",
      });
      expect(completo.asunto).toBeTruthy();
      expect(completo.html).toContain("AquaChile");
      expect(completo.texto).toContain("AQUACHILE");
      expect(completo.html).not.toContain("undefined");
      expect(completo.texto).not.toContain("undefined");
    }

    for (const tipo of Object.keys(PLANTILLAS)) {
      const vacio = PLANTILLAS[tipo]({
        nombre: "",
        candidato: "",
        cargo: "",
        folio: "",
        departamento: "",
        ubicacion: "",
        fecha: "no-es-fecha",
        correo: "",
        telefono: "",
        carpeta: "",
        responsable: "",
        asignadoPor: "",
        prioridad: "",
        estado: "Pendiente",
        fechaEntrevista: "",
        solicitudId: 1,
        cambiadoPor: "",
      });
      expect(vacio.asunto).toBeTruthy();
      expect(vacio.texto).toContain("AQUACHILE");
    }

    const cierre = PLANTILLAS.finalizacion(VARIABLES);
    expect(cierre.texto).toContain("Finalizada");
  });

  it("rechaza un tipo de correo desconocido", async () => {
    await expect(
      enviarCorreo({
        db: dbFalso(),
        tipo: "no-existe",
        para: "ana@correo.cl",
      }),
    ).rejects.toThrow(/Plantilla de correo desconocida/);
  });
});

describe("envío de correos", () => {
  it("registra un error de red y recorta mensajes extensos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    globalThis.fetch.mockRejectedValueOnce(new Error("x".repeat(700)));

    const resultado = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });

    expect(resultado.estado).toBe("error");
    expect(resultado.error).toHaveLength(601);
    expect(resultado.error.endsWith("…")).toBe(true);
  });

  it("usa mensajes de respaldo cuando Resend no entrega detalle", async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({}),
    });
    const sinDetalle = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });
    expect(sinDetalle.error).toContain("HTTP 500");

    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => {
        throw new Error("sin JSON");
      },
    });
    const sinJson = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });
    expect(sinJson.error).toContain("HTTP 400");

    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 422,
      json: async () => ({ error: "dominio inválido" }),
    });
    const conError = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });
    expect(conError.error).toBe("dominio inválido");
  });

  it("omite el envío cuando está deshabilitado, sin destinatario o sin clave", async () => {
    config.correosHabilitados = false;
    const deshabilitado = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });
    expect(deshabilitado.estado).toBe("omitido");
    expect(deshabilitado.error).toMatch(/deshabilitadas/);

    config.correosHabilitados = true;
    config.resendTestRecipient = "";
    const sinDestinatario = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "",
      variables: VARIABLES,
    });
    expect(sinDestinatario.estado).toBe("omitido");
    expect(sinDestinatario.error).toMatch(/destinatario/);

    config.resendApiKey = "";
    const sinClave = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });
    expect(sinClave.estado).toBe("omitido");
    expect(sinClave.error).toMatch(/RESEND_API_KEY/);

    config.resendApiKey = "re_clave_real";
    const bloqueado = await enviarCorreo({
      db: dbFalso(),
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });
    expect(bloqueado.estado).toBe("omitido");
    expect(bloqueado.error).toMatch(/entorno de pruebas/);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("devuelve el registro en memoria si falla la escritura en base de datos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const db = dbFalso(
      vi.fn(async () => {
        throw new Error("tabla no disponible");
      }),
    );

    const resultado = await enviarCorreo({
      db,
      tipo: "prueba",
      para: "ana@correo.cl",
      variables: VARIABLES,
    });

    expect(resultado.estado).toBe("enviado");
    expect(resultado.proveedor_id).toBe("em_unitario");
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("No fue posible registrar el envío"),
    );
  });

  it("usa el correo del usuario o queda omitido cuando no hay destinatario", async () => {
    const conUsuario = await enviarCorreoPrueba(dbFalso(), {
      usuario: { nombre: "Camila Reyes", email: "camila@aquachile.cl" },
    });
    expect(conUsuario.estado).toBe("enviado");
    const cuerpo = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    expect(cuerpo.to).toEqual(["camila@aquachile.cl"]);

    const sinNada = await enviarCorreoPrueba(dbFalso(), {});
    expect(sinNada.estado).toBe("omitido");
  });
});

describe("consultas y notificaciones", () => {
  it("filtra la bitácora por texto, tipo y estado", async () => {
    const db = dbFalso(
      vi.fn(async () => ({
        rows: [
          {
            id: 1,
            tipo: "prueba",
            destinatario: "ana@correo.cl",
            destinatario_original: "ana@correo.cl",
            asunto: "Correo de prueba",
            estado: "enviado",
            proveedor: "Resend",
            proveedor_id: "em_1",
            solicitud_id: null,
            postulacion_id: null,
            error: null,
            enviado_por: "Camila",
            creado_en: "2026-12-15T00:00:00Z",
          },
        ],
      })),
    );

    const filas = await listarCorreos(db, {
      limite: 5,
      tipo: "prueba",
      estado: "enviado",
      q: "ana",
    });

    expect(filas).toHaveLength(1);
    const [sql, valores] = db.query.mock.calls[0];
    expect(sql).toContain("tipo = $1");
    expect(sql).toContain("estado = $2");
    expect(sql).toContain("destinatario ILIKE $3");
    expect(valores).toEqual(["prueba", "enviado", "%ana%", 5]);
    expect(aCorreo(filas[0]).etiqueta).toBe("Correo de prueba");
    expect(aCorreo(null)).toBeNull();
  });

  it("no notifica asignaciones sin responsable ni cambios de estado repetidos", async () => {
    const db = dbFalso();
    expect(
      await notificarAsignacion(db, {
        solicitud: { id: 1 },
        responsable: "",
        asignadoPor: "Camila",
      }),
    ).toEqual([]);

    expect(
      await notificarCambioEstado(db, {
        solicitud: {
          id: 1,
          estado: "En proceso",
          cargo: "Analista",
          candidato_nombre: "Ana",
          candidato_correo: "ana@correo.cl",
        },
        estadoAnterior: "En proceso",
        cambiadoPor: "Camila",
      }),
    ).toEqual([]);
    expect(db.query).not.toHaveBeenCalled();
  });
});
