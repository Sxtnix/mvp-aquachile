import { Router } from "express";
import multer from "multer";
import { config } from "../config.js";
import { asincrono, HttpError, noEncontrado } from "../middleware/errors.js";
import { autorizar, autenticar } from "../middleware/auth.js";
import { idNumerico } from "../middleware/validar.js";
import { aDocumento, aPostulacion } from "../lib/serializers.js";
import { TIPOS_DOCUMENTO, validarDocumento } from "../services/cv.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxCvBytes, files: 1 },
});

const SELECT_POSTULACION = `
  SELECT p.*, ca.nombre AS candidato_nombre, ca.correo AS candidato_correo,
         ca.telefono AS candidato_telefono, cc.codigo AS carpeta,
         a.id AS archivo_id, a.nombre_original, a.mime, a.tamano, a.sha256,
         di.id AS informe_id, di.nombre_original AS informe_nombre,
         di.mime AS informe_mime, di.tamano AS informe_tamano,
         di.autorizacion_transcripcion AS informe_autorizacion,
         di.subido_por AS informe_subido_por, di.subido_en AS informe_subido_en,
         dt.id AS transcripcion_id, dt.nombre_original AS transcripcion_nombre,
         dt.mime AS transcripcion_mime, dt.tamano AS transcripcion_tamano,
         dt.autorizacion_transcripcion AS transcripcion_autorizacion,
         dt.subido_por AS transcripcion_subido_por,
         dt.subido_en AS transcripcion_subido_en,
         o.cargo AS oferta_cargo, o.departamento AS oferta_departamento,
         o.ubicacion AS oferta_ubicacion
    FROM postulaciones p
    JOIN candidatos ca ON ca.id = p.candidato_id
    JOIN ofertas o ON o.id = p.oferta_id
    LEFT JOIN carpetas_cv cc ON cc.id = p.carpeta_cv_id
    LEFT JOIN archivos_cv a ON a.carpeta_id = cc.id
    LEFT JOIN documentos_carpeta di
      ON di.postulacion_id = p.id AND di.tipo = 'informe'
    LEFT JOIN documentos_carpeta dt
      ON dt.postulacion_id = p.id AND dt.tipo = 'transcripcion'`;

function tipoDocumento(valor) {
  const tipo = String(valor || "")
    .trim()
    .toLowerCase();
  if (!TIPOS_DOCUMENTO[tipo]) {
    throw new HttpError(
      400,
      "El tipo de documento debe ser informe o transcripcion.",
    );
  }
  return tipo;
}

function autorizacionDesdeFormulario(valor) {
  return valor === true || valor === "true" || valor === "on" || valor === "1";
}

async function accesoPostulacion(db, usuario, id) {
  const { rows } = await db.query(
    `${SELECT_POSTULACION} WHERE p.id = $1`,
    [id],
  );
  const postulacion = rows[0];
  if (!postulacion) throw noEncontrado("Postulación");
  if (usuario.rol === "EVALUADOR") {
    const { rows: asignadas } = await db.query(
      `SELECT 1 FROM solicitudes
        WHERE candidato_id = $1 AND responsable = $2 LIMIT 1`,
      [postulacion.candidato_id, usuario.nombre],
    );
    if (!asignadas[0]) {
      throw noEncontrado("Postulación");
    }
  }
  return postulacion;
}

export function postulacionesRouter() {
  const router = Router();
  router.use(autenticar);

  router.get(
    "/",
    autorizar("ANALISTA", "EVALUADOR", "JEFATURA"),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const filtros = [];
      const valores = [];
      if (req.usuario.rol === "EVALUADOR") {
        valores.push(req.usuario.nombre);
        filtros.push(
          `EXISTS (SELECT 1 FROM solicitudes s
                    WHERE s.candidato_id = p.candidato_id AND s.responsable = $${valores.length})`,
        );
      }
      const { q = "" } = req.query;
      if (q) {
        valores.push(`%${q}%`);
        filtros.push(
          `(ca.nombre ILIKE $${valores.length} OR ca.correo ILIKE $${valores.length} OR o.cargo ILIKE $${valores.length})`,
        );
      }
      const where = filtros.length ? `WHERE ${filtros.join(" AND ")}` : "";
      const { rows } = await db.query(
        `${SELECT_POSTULACION} ${where} ORDER BY p.id DESC`,
        valores,
      );
      res.json({ datos: rows.map(aPostulacion), total: rows.length });
    }),
  );

  router.get(
    "/:id",
    autorizar("ANALISTA", "EVALUADOR"),
    idNumerico(),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const postulacion = await accesoPostulacion(
        db,
        req.usuario,
        req.params.id,
      );
      res.json({ datos: aPostulacion(postulacion) });
    }),
  );

  router.get(
    "/:id/cv",
    autorizar("ANALISTA", "EVALUADOR"),
    idNumerico(),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const postulacion = await accesoPostulacion(
        db,
        req.usuario,
        req.params.id,
      );
      if (!postulacion.carpeta_cv_id) throw noEncontrado("Currículum");

      const { rows } = await db.query(
        "SELECT * FROM archivos_cv WHERE carpeta_id = $1 ORDER BY id DESC LIMIT 1",
        [postulacion.carpeta_cv_id],
      );
      const archivo = rows[0];
      if (!archivo) throw noEncontrado("Currículum");

      res.setHeader("Content-Type", archivo.mime);
      res.setHeader("Content-Length", String(archivo.tamano));
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(archivo.nombre_original)}"`,
      );
      res.send(Buffer.from(archivo.contenido));
    }),
  );

  router.post(
    "/:id/documentos",
    autorizar("ANALISTA", "EVALUADOR"),
    idNumerico(),
    upload.single("archivo"),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const postulacion = await accesoPostulacion(
        db,
        req.usuario,
        req.params.id,
      );
      const tipo = tipoDocumento(req.body?.tipo);
      const autorizacion = autorizacionDesdeFormulario(
        req.body?.autorizacionTranscripcion,
      );
      if (tipo === "transcripcion" && !autorizacion) {
        throw new HttpError(
          400,
          "Debes confirmar la autorización para usar la transcripción de la entrevista.",
        );
      }
      const archivoInfo = validarDocumento(req.file, tipo);

      const { rows } = await db.query(
        `INSERT INTO documentos_carpeta
          (carpeta_id, postulacion_id, tipo, nombre_original, mime, tamano,
           sha256, contenido, autorizacion_transcripcion, subido_por)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (postulacion_id, tipo) DO UPDATE SET
           carpeta_id = EXCLUDED.carpeta_id,
           nombre_original = EXCLUDED.nombre_original,
           mime = EXCLUDED.mime,
           tamano = EXCLUDED.tamano,
           sha256 = EXCLUDED.sha256,
           contenido = EXCLUDED.contenido,
           autorizacion_transcripcion = EXCLUDED.autorizacion_transcripcion,
           subido_por = EXCLUDED.subido_por,
           subido_en = NOW()
         RETURNING id, tipo, nombre_original, mime, tamano, sha256,
                   autorizacion_transcripcion, subido_por, subido_en`,
        [
          postulacion.carpeta_cv_id,
          postulacion.id,
          tipo,
          req.file.originalname,
          archivoInfo.mime,
          req.file.size,
          archivoInfo.sha256,
          req.file.buffer,
          tipo === "transcripcion" ? autorizacion : false,
          req.usuario.nombre,
        ],
      );
      res.status(201).json({
        datos: aDocumento(rows[0]),
        mensaje: "Documento guardado en la carpeta privada.",
      });
    }),
  );

  router.get(
    "/:id/documentos/:tipo",
    autorizar("ANALISTA", "EVALUADOR"),
    idNumerico(),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const tipo = tipoDocumento(req.params.tipo);
      const postulacion = await accesoPostulacion(
        db,
        req.usuario,
        req.params.id,
      );
      const { rows } = await db.query(
        "SELECT * FROM documentos_carpeta WHERE postulacion_id = $1 AND tipo = $2",
        [postulacion.id, tipo],
      );
      const archivo = rows[0];
      if (!archivo) throw noEncontrado(TIPOS_DOCUMENTO[tipo].etiqueta);
      if (tipo === "transcripcion" && !archivo.autorizacion_transcripcion) {
        throw new HttpError(
          403,
          "La transcripción no cuenta con autorización registrada.",
        );
      }

      res.setHeader("Content-Type", archivo.mime);
      res.setHeader("Content-Length", String(archivo.tamano));
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(archivo.nombre_original)}"`,
      );
      res.send(Buffer.from(archivo.contenido));
    }),
  );

  return router;
}
