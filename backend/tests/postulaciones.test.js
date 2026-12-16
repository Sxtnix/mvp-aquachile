import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { config } from "../src/config.js";
import { validarDocumento } from "../src/services/cv.js";
import {
  DOCX_MINIMO,
  crearEntorno,
  iniciarSesion,
  PDF_MINIMO,
} from "./helpers.js";

let entorno;
let analista;
let evaluador;
let jefatura;
let postulacionId;
let folio;

beforeAll(async () => {
  entorno = await crearEntorno();
  analista = await iniciarSesion(entorno.api, "ANALISTA");
  evaluador = await iniciarSesion(entorno.api, "EVALUADOR");
  jefatura = await iniciarSesion(entorno.api, "JEFATURA");

  const creada = await entorno.api
    .post("/api/publico/postulaciones")
    .field("ofertaId", "1")
    .field("nombre", "Valentina Rojas")
    .field("correo", "valentina.rojas@correo.cl")
    .field("telefono", "+56 9 8123 4455")
    .field("consentimiento", "true")
    .attach("curriculum", PDF_MINIMO, {
      filename: "cv-valentina.pdf",
      contentType: "application/pdf",
    });
  expect(creada.status).toBe(201);
  postulacionId = creada.body.datos.id;
  folio = creada.body.datos.folio;

  // La postulación pública crea una solicitud sin asignar; se asigna al evaluador demo.
  await entorno.db.query(
    "UPDATE solicitudes SET responsable = 'Valeria Ospina' WHERE postulacion_id = $1",
    [postulacionId],
  );
});

afterAll(async () => {
  await entorno.db.close();
});

describe("postulaciones y currículum privado", () => {
  it("lista postulaciones con su carpeta y permite filtrar", async () => {
    const lista = await entorno.api
      .get("/api/postulaciones")
      .set(analista.cabecera);
    expect(lista.status).toBe(200);
    expect(lista.body.datos[0]).toMatchObject({
      folio,
      tieneCv: true,
      carpeta: expect.stringMatching(/^CV-/),
      candidato: { correo: "valentina.rojas@correo.cl" },
      oferta: { cargo: "Técnico de Mantenimiento" },
    });

    const filtrada = await entorno.api
      .get("/api/postulaciones?q=valentina")
      .set(analista.cabecera);
    expect(filtrada.body.total).toBe(1);

    const delEvaluador = await entorno.api
      .get("/api/postulaciones")
      .set(evaluador.cabecera);
    expect(delEvaluador.status).toBe(200);
    expect(delEvaluador.body.total).toBe(1);
  });

  it("obtiene el detalle de la postulación", async () => {
    const detalle = await entorno.api
      .get(`/api/postulaciones/${postulacionId}`)
      .set(analista.cabecera);
    expect(detalle.status).toBe(200);
    expect(detalle.body.datos.archivo.nombreOriginal).toBe("cv-valentina.pdf");

    const inexistente = await entorno.api
      .get("/api/postulaciones/9999")
      .set(analista.cabecera);
    expect(inexistente.status).toBe(404);
  });

  it("descarga el CV solo para usuarios autorizados", async () => {
    const descarga = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/cv`)
      .set(analista.cabecera);
    expect(descarga.status).toBe(200);
    expect(descarga.headers["content-type"]).toContain("application/pdf");
    expect(descarga.headers["content-disposition"]).toContain("attachment");
    expect(descarga.headers["cache-control"]).toContain("no-store");
    expect(descarga.body.length).toBe(PDF_MINIMO.length);

    const evaluadorAsignado = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/cv`)
      .set(evaluador.cabecera);
    expect(evaluadorAsignado.status).toBe(200);

    const sinToken = await entorno.api.get(
      `/api/postulaciones/${postulacionId}/cv`,
    );
    expect(sinToken.status).toBe(401);

    const prohibido = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/cv`)
      .set(jefatura.cabecera);
    expect(prohibido.status).toBe(403);

    const otraPostulacion = await entorno.api
      .get("/api/postulaciones")
      .set(analista.cabecera);
    expect(otraPostulacion.body.datos[0].id).toBe(postulacionId);
  });

  it("valida tipo, tamaño y contenido de los documentos de carpeta", async () => {
    expect(() =>
      validarDocumento({ buffer: Buffer.from("x"), size: 1, originalname: "a.pdf" }, "otro"),
    ).toThrow(/Tipo de documento inválido/);
    expect(() =>
      validarDocumento(
        {
          buffer: Buffer.from("x"),
          size: config.maxCvBytes + 1,
          originalname: "a.pdf",
        },
        "informe",
      ),
    ).toThrow(/tamaño máximo/);
  });

  it("sube informe y transcripción a la carpeta privada con autorización", async () => {
    const sinArchivo = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "informe");
    expect(sinArchivo.status).toBe(400);

    const tipoInvalido = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "otro")
      .attach("archivo", PDF_MINIMO, "doc.pdf");
    expect(tipoInvalido.status).toBe(400);

    const formatoInvalido = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "informe")
      .attach("archivo", Buffer.from("texto plano"), "informe.txt");
    expect(formatoInvalido.status).toBe(422);

    const contenidoFalso = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "informe")
      .attach("archivo", Buffer.from("no es pdf"), "informe.pdf");
    expect(contenidoFalso.status).toBe(422);

    const informe = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "informe")
      .attach("archivo", PDF_MINIMO, {
        filename: "informe-psicolaboral.pdf",
        contentType: "application/pdf",
      });
    expect(informe.status).toBe(201);
    expect(informe.body.datos).toMatchObject({
      tipo: "informe",
      nombreOriginal: "informe-psicolaboral.pdf",
      mime: "application/pdf",
      tamano: PDF_MINIMO.length,
      subidoPor: "Camila Reyes",
      autorizacionTranscripcion: false,
    });

    const sinAutorizacion = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "transcripcion")
      .attach("archivo", DOCX_MINIMO, {
        filename: "transcripcion.docx",
        contentType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
    expect(sinAutorizacion.status).toBe(400);
    expect(sinAutorizacion.body.error).toMatch(/autorización/i);

    const transcripcion = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(evaluador.cabecera)
      .field("tipo", "transcripcion")
      .field("autorizacionTranscripcion", "true")
      .attach("archivo", Buffer.from("Notas de entrevista: buena disposición."), {
        filename: "notas-entrevista.txt",
        contentType: "text/plain",
      });
    expect(transcripcion.status).toBe(201);
    expect(transcripcion.body.datos).toMatchObject({
      tipo: "transcripcion",
      mime: "text/plain",
      autorizacionTranscripcion: true,
      subidoPor: "Valeria Ospina",
    });

    const reemplazo = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(analista.cabecera)
      .field("tipo", "informe")
      .attach("archivo", DOCX_MINIMO, {
        filename: "informe-v2.docx",
        contentType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
    expect(reemplazo.status).toBe(201);
    expect(reemplazo.body.datos.nombreOriginal).toBe("informe-v2.docx");

    const detalle = await entorno.api
      .get(`/api/postulaciones/${postulacionId}`)
      .set(analista.cabecera);
    expect(detalle.body.datos.tieneInforme).toBe(true);
    expect(detalle.body.datos.tieneTranscripcion).toBe(true);
    expect(detalle.body.datos.documentos.informe.nombreOriginal).toBe(
      "informe-v2.docx",
    );
    expect(
      detalle.body.datos.documentos.transcripcion.autorizacionTranscripcion,
    ).toBe(true);

    const { rows } = await entorno.db.query(
      "SELECT COUNT(*)::int AS total FROM documentos_carpeta WHERE postulacion_id = $1",
      [postulacionId],
    );
    expect(rows[0].total).toBe(2);
  });

  it("descarga documentos solo con autorización y controla acceso", async () => {
    const informe = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/documentos/informe`)
      .set(analista.cabecera);
    expect(informe.status).toBe(200);
    expect(informe.headers["content-type"]).toContain(
      "application/vnd.openxmlformats-officedocument",
    );
    expect(informe.headers["cache-control"]).toContain("no-store");
    expect(informe.headers["content-disposition"]).toContain("attachment");
    expect(Number(informe.headers["content-length"])).toBe(DOCX_MINIMO.length);

    const transcripcion = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/documentos/transcripcion`)
      .set(evaluador.cabecera);
    expect(transcripcion.status).toBe(200);
    expect(transcripcion.headers["content-type"]).toContain("text/plain");
    expect(transcripcion.text).toMatch(/buena disposición/);

    const sinToken = await entorno.api.get(
      `/api/postulaciones/${postulacionId}/documentos/informe`,
    );
    expect(sinToken.status).toBe(401);

    const jefaturaProhibida = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/documentos/informe`)
      .set(jefatura.cabecera);
    expect(jefaturaProhibida.status).toBe(403);

    const jefaturaLista = await entorno.api
      .get("/api/postulaciones")
      .set(jefatura.cabecera);
    expect(jefaturaLista.status).toBe(200);
    expect(jefaturaLista.body.datos[0].id).toBe(postulacionId);

    const tipoInvalido = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/documentos/otro`)
      .set(analista.cabecera);
    expect(tipoInvalido.status).toBe(400);

    await entorno.db.query(
      "UPDATE solicitudes SET responsable = 'Otra Persona' WHERE candidato_id IN (SELECT candidato_id FROM postulaciones WHERE id = $1)",
      [postulacionId],
    );
    const noAsignado = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/documentos/informe`)
      .set(evaluador.cabecera);
    expect(noAsignado.status).toBe(404);
    const noAsignadoSubida = await entorno.api
      .post(`/api/postulaciones/${postulacionId}/documentos`)
      .set(evaluador.cabecera)
      .field("tipo", "informe")
      .attach("archivo", PDF_MINIMO, "informe.pdf");
    expect(noAsignadoSubida.status).toBe(404);
    await entorno.db.query(
      "UPDATE solicitudes SET responsable = 'Valeria Ospina' WHERE candidato_id IN (SELECT candidato_id FROM postulaciones WHERE id = $1)",
      [postulacionId],
    );
  });

  it("responde 404 cuando falta un documento o la postulación no existe", async () => {
    const { rows } = await entorno.db.query(
      "SELECT candidato_id FROM postulaciones WHERE id = $1",
      [postulacionId],
    );
    const { rows: nueva } = await entorno.db.query(
      `INSERT INTO postulaciones (folio, oferta_id, candidato_id, fecha, consentimiento)
       VALUES ('AQ-TEST-SIN-DOCS', 3, $1, '2026-11-02', TRUE) RETURNING id`,
      [rows[0].candidato_id],
    );
    const sinDoc = await entorno.api
      .get(`/api/postulaciones/${nueva[0].id}/documentos/informe`)
      .set(analista.cabecera);
    expect(sinDoc.status).toBe(404);

    const noExiste = await entorno.api
      .get("/api/postulaciones/9999/documentos/informe")
      .set(analista.cabecera);
    expect(noExiste.status).toBe(404);
  });

  it("bloquea la descarga de transcripción sin autorización registrada", async () => {
    await entorno.db.query(
      "UPDATE documentos_carpeta SET autorizacion_transcripcion = FALSE WHERE postulacion_id = $1 AND tipo = 'transcripcion'",
      [postulacionId],
    );
    const respuesta = await entorno.api
      .get(`/api/postulaciones/${postulacionId}/documentos/transcripcion`)
      .set(analista.cabecera);
    expect(respuesta.status).toBe(403);
    await entorno.db.query(
      "UPDATE documentos_carpeta SET autorizacion_transcripcion = TRUE WHERE postulacion_id = $1 AND tipo = 'transcripcion'",
      [postulacionId],
    );
  });

  it("oculta postulaciones a evaluadores no asignados y sin CV", async () => {
    await entorno.db.query(
      "UPDATE solicitudes SET responsable = 'Otra Persona' WHERE candidato_id IN (SELECT candidato_id FROM postulaciones WHERE id = $1)",
      [postulacionId],
    );
    const ajena = await entorno.api
      .get(`/api/postulaciones/${postulacionId}`)
      .set(evaluador.cabecera);
    expect(ajena.status).toBe(404);

    const lista = await entorno.api
      .get("/api/postulaciones")
      .set(evaluador.cabecera);
    expect(lista.body.total).toBe(0);

    await entorno.db.query(
      "UPDATE solicitudes SET responsable = 'Valeria Ospina' WHERE candidato_id IN (SELECT candidato_id FROM postulaciones WHERE id = $1)",
      [postulacionId],
    );
  });

  it("responde 404 cuando no existe archivo de currículum", async () => {
    const { rows } = await entorno.db.query(
      "SELECT candidato_id FROM postulaciones WHERE id = $1",
      [postulacionId],
    );
    const { rows: nueva } = await entorno.db.query(
      `INSERT INTO postulaciones (folio, oferta_id, candidato_id, fecha, consentimiento)
       VALUES ('AQ-TEST-SIN-CV', 2, $1, '2026-11-01', TRUE) RETURNING id`,
      [rows[0].candidato_id],
    );
    const respuesta = await entorno.api
      .get(`/api/postulaciones/${nueva[0].id}/cv`)
      .set(analista.cabecera);
    expect(respuesta.status).toBe(404);
  });
});
