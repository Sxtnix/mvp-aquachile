import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../src/config.js";
import { crearEntorno, iniciarSesion, PDF_MINIMO } from "./helpers.js";

let entorno;

beforeAll(async () => {
  entorno = await crearEntorno();
});

afterAll(async () => {
  await entorno.db.close();
});

beforeEach(() => {
  config.resendApiKey = "test-resend-key";
  config.resendTestRecipient = "diegoxmegalala@gmail.com";
  config.correosHabilitados = true;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ id: "em_test_123" }),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  config.resendApiKey = "";
  config.resendTestRecipient = "";
  config.correosHabilitados = true;
});

function postular(api, campos = {}) {
  let peticion = api.post("/api/publico/postulaciones");
  for (const [clave, valor] of Object.entries(campos)) {
    peticion = peticion.field(clave, String(valor));
  }
  return peticion.attach("curriculum", PDF_MINIMO, {
    filename: "cv.pdf",
    contentType: "application/pdf",
  });
}

const datosPostulacion = {
  ofertaId: 1,
  nombre: "Postulante Correos",
  telefono: "+56 9 6000 1122",
  consentimiento: true,
};

describe("notificaciones por correo con Resend", () => {
  it("envía confirmación al postulante y aviso al analista sin adjuntar el CV", async () => {
    const respuesta = await postular(entorno.api, {
      ...datosPostulacion,
      correo: "correos.postulante@correo.cl",
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos.notificaciones).toEqual([
      { tipo: "postulacion_recibida", estado: "enviado" },
      { tipo: "nueva_postulacion", estado: "enviado" },
    ]);

    const llamadas = globalThis.fetch.mock.calls;
    expect(llamadas).toHaveLength(2);
    expect(llamadas[0][0]).toBe(config.resendUrl);

    const [confirmacion, aviso] = llamadas.map(([, opciones]) =>
      JSON.parse(opciones.body),
    );
    expect(confirmacion.to).toEqual(["diegoxmegalala@gmail.com"]);
    expect(confirmacion.subject).toContain(respuesta.body.datos.folio);
    expect(confirmacion.html).toContain("Recibimos tu postulación");
    expect(confirmacion.html).toContain("no incluye currículums");
    expect(confirmacion.text).toContain("Folio:");
    expect(confirmacion).not.toHaveProperty("attachments");
    expect(aviso.subject).toContain("Nueva postulación");
    expect(aviso.html).toContain("correos.postulante@correo.cl");
    expect(JSON.stringify(confirmacion)).not.toContain("%PDF");
    expect(JSON.stringify(aviso)).not.toContain("%PDF");

    const { rows } = await entorno.db.query(
      "SELECT * FROM correos WHERE solicitud_id = $1 ORDER BY id",
      [respuesta.body.datos.solicitudId],
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      tipo: "postulacion_recibida",
      destinatario_original: "correos.postulante@correo.cl",
      estado: "enviado",
      proveedor: "Resend",
      proveedor_id: "em_test_123",
    });
    expect(rows[1]).toMatchObject({
      tipo: "nueva_postulacion",
      destinatario_original: "analista@aquachile.cl",
    });
  });

  it("registra el error de Resend pero no bloquea la postulación", async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 422,
      json: async () => ({ message: "El dominio no está verificado." }),
    });

    const respuesta = await postular(entorno.api, {
      ...datosPostulacion,
      correo: "correos.fallo@correo.cl",
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos.notificaciones[0]).toEqual({
      tipo: "postulacion_recibida",
      estado: "error",
    });

    const { rows } = await entorno.db.query(
      "SELECT * FROM correos WHERE solicitud_id = $1 AND tipo = 'postulacion_recibida'",
      [respuesta.body.datos.solicitudId],
    );
    expect(rows[0].estado).toBe("error");
    expect(rows[0].error).toContain("dominio no está verificado");
    expect(rows[0].proveedor_id).toBeNull();
  });

  it("omite el envío y lo registra cuando falta la API key", async () => {
    config.resendApiKey = "";

    const respuesta = await postular(entorno.api, {
      ...datosPostulacion,
      correo: "correos.sin.clave@correo.cl",
    });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos.notificaciones[0].estado).toBe("omitido");
    expect(globalThis.fetch).not.toHaveBeenCalled();

    const { rows } = await entorno.db.query(
      "SELECT * FROM correos WHERE solicitud_id = $1 AND tipo = 'postulacion_recibida'",
      [respuesta.body.datos.solicitudId],
    );
    expect(rows[0].estado).toBe("omitido");
    expect(rows[0].error).toMatch(/RESEND_API_KEY/);
  });

  it("notifica asignación, avance y cierre del proceso", async () => {
    const analista = await iniciarSesion(entorno.api, "ANALISTA");
    const creada = await entorno.api
      .post("/api/solicitudes")
      .set(analista.cabecera)
      .send({
        candidatoId: 9,
        responsable: "Valeria Ospina",
        prioridad: "Alta",
        observaciones: "Solicitud para validar notificaciones.",
        fechaEntrevista: "2027-01-15",
        fechaSolicitud: "2026-12-15",
      });

    expect(creada.status).toBe(201);
    expect(creada.body.notificaciones).toEqual([
      {
        tipo: "asignacion",
        estado: "enviado",
        destinatario: "evaluador@aquachile.cl",
      },
    ]);

    const { rows: asignaciones } = await entorno.db.query(
      "SELECT * FROM correos WHERE tipo = 'asignacion' AND solicitud_id = $1",
      [creada.body.datos.id],
    );
    expect(asignaciones).toHaveLength(1);
    expect(asignaciones[0].destinatario).toBe("diegoxmegalala@gmail.com");
    expect(asignaciones[0].destinatario_original).toBe(
      "evaluador@aquachile.cl",
    );

    const avance = await entorno.api
      .patch(`/api/solicitudes/${creada.body.datos.id}/estado`)
      .set(analista.cabecera)
      .send({ estado: "En proceso" });
    expect(avance.status).toBe(200);
    expect(avance.body.notificaciones[0]).toMatchObject({
      tipo: "cambio_estado",
      estado: "enviado",
      destinatario: "constanza.fuentes@correo.cl",
    });

    const evaluador = await iniciarSesion(entorno.api, "EVALUADOR");
    const cierre = await entorno.api
      .put(`/api/solicitudes/${creada.body.datos.id}/evaluacion`)
      .set(evaluador.cabecera)
      .send({
        fechaEvaluacion: "2026-12-15",
        resultado: "Apto",
        categoria: "Recomendado",
        observaciones: "Evaluación de prueba para el cierre del proceso.",
        finalizar: true,
      });

    expect(cierre.status).toBe(200);
    expect(cierre.body.notificaciones).toEqual([
      {
        tipo: "finalizacion",
        estado: "enviado",
        destinatario: "constanza.fuentes@correo.cl",
      },
    ]);

    const { rows } = await entorno.db.query(
      `SELECT tipo, estado, destinatario_original, asunto FROM correos
        WHERE solicitud_id = $1 ORDER BY id`,
      [creada.body.datos.id],
    );
    expect(rows.map((fila) => fila.tipo)).toEqual([
      "asignacion",
      "cambio_estado",
      "finalizacion",
    ]);
    expect(rows.every((fila) => fila.estado === "enviado")).toBe(true);
    expect(rows.every((fila) => !fila.asunto.includes("CV"))).toBe(true);
  });

  it("expone la bitácora de correos a analista y jefatura, no al evaluador", async () => {
    const analista = await iniciarSesion(entorno.api, "ANALISTA");
    const jefatura = await iniciarSesion(entorno.api, "JEFATURA");
    const evaluador = await iniciarSesion(entorno.api, "EVALUADOR");

    const listado = await entorno.api
      .get("/api/notificaciones?limite=10")
      .set(analista.cabecera);
    expect(listado.status).toBe(200);
    expect(listado.body.total).toBeGreaterThan(0);
    expect(listado.body.datos[0]).toHaveProperty("etiqueta");
    expect(listado.body.resumen).toHaveProperty("enviado");

    const comoJefatura = await entorno.api
      .get("/api/notificaciones?estado=enviado&limite=5")
      .set(jefatura.cabecera);
    expect(comoJefatura.status).toBe(200);
    expect(
      comoJefatura.body.datos.every((correo) => correo.estado === "enviado"),
    ).toBe(true);

    const filtrado = await entorno.api
      .get("/api/notificaciones?tipo=prueba")
      .set(jefatura.cabecera);
    expect(filtrado.status).toBe(200);

    const prohibido = await entorno.api
      .get("/api/notificaciones")
      .set(evaluador.cabecera);
    expect(prohibido.status).toBe(403);

    const invalido = await entorno.api
      .get("/api/notificaciones?tipo=no-existe")
      .set(analista.cabecera);
    expect(invalido.status).toBe(400);

    const sinSesion = await entorno.api.get("/api/notificaciones");
    expect(sinSesion.status).toBe(401);

    const estado = await entorno.api
      .get("/api/notificaciones/estado")
      .set(analista.cabecera);
    expect(estado.status).toBe(200);
    expect(estado.body.datos).toMatchObject({
      proveedor: "Resend",
      configurado: true,
      modoPrueba: true,
    });
  });

  it("envía un correo de prueba desde el endpoint autenticado", async () => {
    const analista = await iniciarSesion(entorno.api, "ANALISTA");
    const respuesta = await entorno.api
      .post("/api/notificaciones/prueba")
      .set(analista.cabecera)
      .send({ para: "destino.prueba@correo.cl" });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.datos).toMatchObject({
      tipo: "prueba",
      estado: "enviado",
      destinatario: "diegoxmegalala@gmail.com",
      destinatarioOriginal: "destino.prueba@correo.cl",
    });

    const cuerpo = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    expect(cuerpo.to).toEqual(["diegoxmegalala@gmail.com"]);
    expect(cuerpo.subject).toContain("Correo de prueba");

    const porDefecto = await entorno.api
      .post("/api/notificaciones/prueba")
      .set(analista.cabecera)
      .send({});
    expect(porDefecto.status).toBe(201);

    const evaluador = await iniciarSesion(entorno.api, "EVALUADOR");
    const prohibido = await entorno.api
      .post("/api/notificaciones/prueba")
      .set(evaluador.cabecera)
      .send({});
    expect(prohibido.status).toBe(403);
  });

  it("informa el error cuando Resend rechaza un correo de prueba", async () => {
    const analista = await iniciarSesion(entorno.api, "ANALISTA");
    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ message: "Demasiadas solicitudes." }),
    });

    const respuesta = await entorno.api
      .post("/api/notificaciones/prueba")
      .set(analista.cabecera)
      .send({});
    expect(respuesta.status).toBe(502);
    expect(respuesta.body.error).toContain("Demasiadas solicitudes");

    const { rows } = await entorno.db.query(
      "SELECT * FROM correos WHERE tipo = 'prueba' AND estado = 'error' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0].error).toContain("Demasiadas solicitudes");
  });
});
