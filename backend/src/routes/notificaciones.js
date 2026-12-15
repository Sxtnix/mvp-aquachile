import { Router } from "express";
import { z } from "zod";
import { autorizar, autenticar } from "../middleware/auth.js";
import { validar } from "../middleware/validar.js";
import { asincrono, HttpError } from "../middleware/errors.js";
import {
  ETIQUETAS_CORREO,
  aCorreo,
  enviarCorreoPrueba,
  estadoCorreos,
  listarCorreos,
} from "../services/correos.js";

const tiposCorreo = Object.keys(ETIQUETAS_CORREO);

const consultaSchema = z.object({
  limite: z.coerce.number().int().min(1).max(200).optional().default(50),
  tipo: z.enum(tiposCorreo).optional(),
  estado: z.enum(["enviado", "error", "omitido"]).optional(),
  q: z.string().trim().max(120).optional().default(""),
});

const pruebaSchema = z.object({
  para: z
    .string()
    .trim()
    .toLowerCase()
    .email("Correo inválido.")
    .max(200)
    .optional()
    .default(""),
});

export function notificacionesRouter() {
  const router = Router();
  router.use(autenticar);

  router.get(
    "/estado",
    asincrono(async (req, res) => {
      res.json({ datos: estadoCorreos() });
    }),
  );

  router.get(
    "/",
    autorizar("ANALISTA", "JEFATURA"),
    validar(consultaSchema, "query"),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const filas = await listarCorreos(db, req.queryValidada);
      const resumen = filas.reduce(
        (acumulado, fila) => {
          acumulado[fila.estado] = (acumulado[fila.estado] || 0) + 1;
          return acumulado;
        },
        { enviado: 0, error: 0, omitido: 0 },
      );
      res.json({
        datos: filas.map(aCorreo),
        total: filas.length,
        resumen,
      });
    }),
  );

  router.post(
    "/prueba",
    autorizar("ANALISTA"),
    validar(pruebaSchema),
    asincrono(async (req, res) => {
      const db = req.app.locals.db;
      const registro = await enviarCorreoPrueba(db, {
        para: req.body.para,
        usuario: req.usuario,
      });
      if (registro.estado === "error") {
        throw new HttpError(
          502,
          `Resend rechazó el correo: ${registro.error || "error desconocido"}`,
        );
      }
      if (registro.estado === "omitido") {
        throw new HttpError(
          503,
          registro.error ||
            "El envío de correos no está configurado en este entorno.",
        );
      }
      res.status(201).json({
        datos: aCorreo(registro),
        mensaje: `Correo de prueba enviado a ${registro.destinatario}.`,
      });
    }),
  );

  return router;
}
