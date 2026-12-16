import { useState } from "react";
import { formatFecha } from "../utils/fechas.js";

const MAX_BYTES = 5 * 1024 * 1024;

function BotonDescarga({ etiqueta, descargando, onClick }) {
  return (
    <button
      type="button"
      className="btn btn-sm btn-outline-marca"
      onClick={onClick}
      disabled={Boolean(descargando)}
    >
      <i className="bi bi-download me-1" aria-hidden="true" />
      {descargando ? "Descargando…" : etiqueta}
    </button>
  );
}

/**
 * Panel de la carpeta privada de una postulación: currículum, informe
 * psicolaboral y transcripción o notas de entrevista (con autorización).
 */
export default function CarpetaPrivada({
  postulacion,
  onSubir,
  onDescargarDocumento,
  onDescargarCv,
}) {
  const [archivoInforme, setArchivoInforme] = useState(null);
  const [archivoTranscripcion, setArchivoTranscripcion] = useState(null);
  const [autorizacion, setAutorizacion] = useState(false);
  const [enviando, setEnviando] = useState(null);
  const [descargando, setDescargando] = useState(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const informe = postulacion.documentos?.informe || null;
  const transcripcion = postulacion.documentos?.transcripcion || null;

  const enviar = async (evento, tipo) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    setError("");
    setMensaje("");
    const archivo = tipo === "informe" ? archivoInforme : archivoTranscripcion;
    if (!archivo) {
      setError(
        tipo === "informe"
          ? "Selecciona un archivo para el informe psicolaboral."
          : "Selecciona un archivo para la transcripción.",
      );
      return;
    }
    if (archivo.size > MAX_BYTES) {
      setError("El archivo supera el tamaño máximo permitido de 5 MB.");
      return;
    }
    if (tipo === "transcripcion" && !autorizacion) {
      setError(
        "Debes confirmar la autorización para usar la transcripción de la entrevista.",
      );
      return;
    }
    setEnviando(tipo);
    try {
      await onSubir(postulacion.id, {
        tipo,
        archivo,
        autorizacionTranscripcion: tipo === "transcripcion" && autorizacion,
      });
      formulario.reset();
      setArchivoInforme(null);
      setArchivoTranscripcion(null);
      if (tipo === "transcripcion") setAutorizacion(false);
      setMensaje(
        tipo === "informe"
          ? "Informe psicolaboral guardado en la carpeta privada."
          : "Transcripción guardada con autorización registrada.",
      );
    } catch (fallo) {
      setError(fallo.message || "No fue posible guardar el documento.");
    } finally {
      setEnviando(null);
    }
  };

  const descargarDocumento = async (tipo, nombreArchivo) => {
    setError("");
    setDescargando(tipo);
    try {
      await onDescargarDocumento(postulacion.id, tipo, nombreArchivo);
    } catch (fallo) {
      setError(fallo.message || "No fue posible descargar el documento.");
    } finally {
      setDescargando(null);
    }
  };

  const descargarCv = async () => {
    if (!onDescargarCv) return;
    setDescargando("cv");
    try {
      await onDescargarCv();
    } finally {
      setDescargando(null);
    }
  };

  return (
    <section
      className="carpeta-privada border rounded p-3"
      aria-label={`Carpeta privada de ${postulacion.folio}`}
    >
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
        <div>
          <h3 className="h6 mb-1">
            <i className="bi bi-folder2-open texto-aqua me-1" aria-hidden="true" />
            Carpeta privada · {postulacion.carpeta || "Sin código"}
          </h3>
          <p className="small text-secondary mb-0">
            Documentos restringidos al equipo autorizado. El informe y la
            transcripción se validan por formato, tamaño (máximo 5 MB) y
            autorización de uso.
          </p>
        </div>
        <span className="badge-vc estado-publicada align-self-start">
          <i className="bi bi-shield-lock" aria-hidden="true" />
          Acceso restringido
        </span>
      </div>

      {error ? (
        <div className="alert alert-danger small py-2" role="alert">
          <i className="bi bi-exclamation-circle me-1" aria-hidden="true" />
          {error}
        </div>
      ) : null}
      {mensaje ? (
        <div className="alert alert-success small py-2" role="status">
          <i className="bi bi-check-circle me-1" aria-hidden="true" />
          {mensaje}
        </div>
      ) : null}

      <div className="row g-3">
        <div className="col-12 col-lg-4">
          <article className="carpeta-documento border rounded p-3 h-100">
            <h4 className="h6 mb-2">
              <i className="bi bi-file-earmark-person me-1" aria-hidden="true" />
              Currículum
            </h4>
            {postulacion.tieneCv ? (
              <>
                <p className="small fw-semibold mb-1">
                  {postulacion.archivo?.nombreOriginal || "Currículum"}
                </p>
                <p className="small text-secondary mb-2">
                  Recibido en la postulación pública.
                </p>
                <BotonDescarga
                  etiqueta="Descargar CV"
                  descargando={descargando === "cv"}
                  onClick={descargarCv}
                />
              </>
            ) : (
              <p className="small text-secondary mb-0">
                Esta postulación no tiene currículum adjunto.
              </p>
            )}
          </article>
        </div>

        <div className="col-12 col-lg-4">
          <article className="carpeta-documento border rounded p-3 h-100">
            <h4 className="h6 mb-2">
              <i className="bi bi-clipboard2-pulse me-1" aria-hidden="true" />
              Informe psicolaboral
            </h4>
            {informe ? (
              <div className="mb-3">
                <p className="small fw-semibold mb-1">
                  {informe.nombreOriginal}
                </p>
                <p className="small text-secondary mb-2">
                  Subido por {informe.subidoPor || "equipo"} ·{" "}
                  {formatFecha(String(informe.subidoEn || "").slice(0, 10))}
                </p>
                <BotonDescarga
                  etiqueta="Descargar informe"
                  descargando={descargando === "informe"}
                  onClick={() =>
                    descargarDocumento("informe", informe.nombreOriginal)
                  }
                />
              </div>
            ) : (
              <p className="small text-secondary mb-2">
                Aún no se ha cargado el informe psicolaboral.
              </p>
            )}

            <form onSubmit={(evento) => enviar(evento, "informe")} noValidate>
              <label
                className="form-label small mb-1"
                htmlFor={`informe-${postulacion.id}`}
              >
                {informe ? "Reemplazar informe (PDF, DOC o DOCX)" : "Subir informe (PDF, DOC o DOCX)"}
              </label>
              <input
                id={`informe-${postulacion.id}`}
                type="file"
                className="form-control form-control-sm"
                accept=".pdf,.doc,.docx"
                onChange={(evento) =>
                  setArchivoInforme(evento.target.files?.[0] || null)
                }
              />
              <button
                type="submit"
                className="btn btn-sm btn-marca mt-2"
                disabled={enviando === "informe"}
              >
                <i className="bi bi-upload me-1" aria-hidden="true" />
                {enviando === "informe" ? "Guardando…" : "Subir informe"}
              </button>
            </form>
          </article>
        </div>

        <div className="col-12 col-lg-4">
          <article className="carpeta-documento border rounded p-3 h-100">
            <h4 className="h6 mb-2">
              <i className="bi bi-mic me-1" aria-hidden="true" />
              Transcripción / notas de entrevista
            </h4>
            {transcripcion ? (
              <div className="mb-3">
                <p className="small fw-semibold mb-1">
                  {transcripcion.nombreOriginal}
                </p>
                <p className="small text-secondary mb-2">
                  Subido por {transcripcion.subidoPor || "equipo"} ·{" "}
                  {formatFecha(String(transcripcion.subidoEn || "").slice(0, 10))}
                </p>
                <p className="small mb-2">
                  {transcripcion.autorizacionTranscripcion ? (
                    <span className="badge-vc estado-finalizada">
                      <i className="bi bi-shield-check" aria-hidden="true" />
                      Autorización registrada
                    </span>
                  ) : (
                    <span className="badge-vc estado-rechazada">
                      <i className="bi bi-shield-exclamation" aria-hidden="true" />
                      Sin autorización
                    </span>
                  )}
                </p>
                <BotonDescarga
                  etiqueta="Descargar transcripción"
                  descargando={descargando === "transcripcion"}
                  onClick={() =>
                    descargarDocumento(
                      "transcripcion",
                      transcripcion.nombreOriginal,
                    )
                  }
                />
              </div>
            ) : (
              <p className="small text-secondary mb-2">
                Aún no hay transcripción ni notas de entrevista.
              </p>
            )}

            <form
              onSubmit={(evento) => enviar(evento, "transcripcion")}
              noValidate
            >
              <label
                className="form-label small mb-1"
                htmlFor={`transcripcion-${postulacion.id}`}
              >
                {transcripcion
                  ? "Reemplazar transcripción (PDF, DOC, DOCX o TXT)"
                  : "Subir transcripción (PDF, DOC, DOCX o TXT)"}
              </label>
              <input
                id={`transcripcion-${postulacion.id}`}
                type="file"
                className="form-control form-control-sm"
                accept=".pdf,.doc,.docx,.txt"
                onChange={(evento) =>
                  setArchivoTranscripcion(evento.target.files?.[0] || null)
                }
              />
              <div className="form-check mt-2">
                <input
                  id={`autorizacion-${postulacion.id}`}
                  type="checkbox"
                  className="form-check-input"
                  checked={autorizacion}
                  onChange={(evento) => setAutorizacion(evento.target.checked)}
                />
                <label
                  className="form-check-label small"
                  htmlFor={`autorizacion-${postulacion.id}`}
                >
                  Cuento con autorización del candidato para usar la
                  transcripción de la entrevista.
                </label>
              </div>
              <button
                type="submit"
                className="btn btn-sm btn-marca mt-2"
                disabled={enviando === "transcripcion"}
              >
                <i className="bi bi-upload me-1" aria-hidden="true" />
                {enviando === "transcripcion"
                  ? "Guardando…"
                  : "Subir transcripción"}
              </button>
            </form>
          </article>
        </div>
      </div>
    </section>
  );
}
