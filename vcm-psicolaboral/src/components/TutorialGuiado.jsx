import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const PASOS = {
  analista: [
    {
      icono: "bi-speedometer2",
      titulo: "Revisa el dashboard",
      descripcion:
        "Consulta los indicadores generales del proceso, las ofertas publicadas y las últimas postulaciones recibidas desde el portal público.",
      enlace: "/",
      enlaceTexto: "Ir al dashboard",
    },
    {
      icono: "bi-people",
      titulo: "Gestiona candidatos y ofertas",
      descripcion:
        "Registra candidatos, crea ofertas laborales y publícalas para que estén disponibles en el portal de postulaciones.",
      enlace: "/candidatos",
      enlaceTexto: "Ver candidatos",
    },
    {
      icono: "bi-clipboard2-check",
      titulo: "Atiende las solicitudes",
      descripcion:
        "Usa la vista Lista o Kanban para priorizar solicitudes, asignar responsables y avanzar los estados hasta finalizar cada evaluación.",
      enlace: "/solicitudes",
      enlaceTexto: "Ir a solicitudes",
    },
    {
      icono: "bi-folder2-open",
      titulo: "Administra la carpeta privada",
      descripcion:
        "En Postulaciones descarga el currículum y sube el informe psicolaboral o la transcripción de entrevista. La transcripción exige registrar autorización.",
      enlace: "/postulaciones",
      enlaceTexto: "Abrir postulaciones",
    },
    {
      icono: "bi-envelope-paper",
      titulo: "Revisa las notificaciones",
      descripcion:
        "Consulta la bitácora de correos enviados con Resend y verifica el estado del proveedor antes de dar por cerrada una comunicación.",
      enlace: "/notificaciones",
      enlaceTexto: "Ver notificaciones",
    },
  ],
  evaluador: [
    {
      icono: "bi-clipboard-pulse",
      titulo: "Revisa tu bandeja de evaluaciones",
      descripcion:
        "Solo verás las solicitudes que tienes asignadas como responsable. Prioriza las pendientes y en proceso.",
      enlace: "/solicitudes",
      enlaceTexto: "Ir a mi bandeja",
    },
    {
      icono: "bi-pencil-square",
      titulo: "Registra la evaluación psicolaboral",
      descripcion:
        "Ingresa el resultado, la categoría y las observaciones de la entrevista. Puedes guardar como borrador o finalizar la solicitud.",
      enlace: "/solicitudes",
      enlaceTexto: "Ver solicitudes",
    },
    {
      icono: "bi-folder2-open",
      titulo: "Completa la carpeta privada",
      descripcion:
        "Descarga el currículum y sube el informe psicolaboral y la transcripción o notas de entrevista. Confirma la autorización antes de guardar la transcripción.",
      enlace: "/postulaciones",
      enlaceTexto: "Abrir postulaciones",
    },
    {
      icono: "bi-shield-lock",
      titulo: "Protege los antecedentes",
      descripcion:
        "Los documentos son privados y solo se descargan con autorización. No compartas transcripciones ni informes fuera del equipo autorizado.",
    },
  ],
  jefatura: [
    {
      icono: "bi-graph-up",
      titulo: "Supervisa el proceso completo",
      descripcion:
        "El perfil de jefatura es de solo consulta: revisa indicadores, ofertas, postulaciones y evaluaciones sin modificar registros.",
      enlace: "/",
      enlaceTexto: "Ver dashboard",
    },
    {
      icono: "bi-funnel",
      titulo: "Filtra y revisa la carga",
      descripcion:
        "En el panel de control de la jefatura filtra por estado, familia, responsable y fechas para detectar cuellos de botella.",
      enlace: "/",
      enlaceTexto: "Ir al panel",
    },
    {
      icono: "bi-exclamation-triangle",
      titulo: "Detecta casos vencidos",
      descripcion:
        "Revisa las solicitudes no finalizadas con entrevista pasada o más de 30 días abiertas y coordina su seguimiento con el equipo.",
      enlace: "/solicitudes",
      enlaceTexto: "Revisar solicitudes",
    },
    {
      icono: "bi-envelope-paper",
      titulo: "Audita las notificaciones",
      descripcion:
        "Consulta la bitácora de correos y el estado del proveedor Resend para verificar que las comunicaciones se estén registrando.",
      enlace: "/notificaciones",
      enlaceTexto: "Ver notificaciones",
    },
  ],
};

const NOMBRE_PERFIL = {
  analista: "Analista de Reclutamiento",
  evaluador: "Profesional Evaluador",
  jefatura: "Jefatura",
};

export default function TutorialGuiado({
  perfil = "analista",
  abierto = false,
  alCerrar,
}) {
  const [indice, setIndice] = useState(0);
  const pasos = PASOS[perfil] || PASOS.analista;

  useEffect(() => {
    if (!abierto) return undefined;
    const alTeclear = (evento) => {
      if (evento.key === "Escape") alCerrar?.();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto, alCerrar]);

  if (!abierto) return null;

  const paso = pasos[indice] || pasos[0];
  const esUltimo = indice >= pasos.length - 1;

  return (
    <>
      <div className="modal-backdrop show" />
      <div
        className="modal d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-titulo"
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5" id="tutorial-titulo">
                <i className="bi bi-question-circle texto-aqua me-1" aria-hidden="true" />
                Tutorial guiado · {NOMBRE_PERFIL[perfil] || NOMBRE_PERFIL.analista}
              </h2>
              <button
                type="button"
                className="btn-close"
                aria-label="Cerrar tutorial"
                onClick={() => alCerrar?.()}
              />
            </div>
            <div className="modal-body">
              <div className="d-flex justify-content-between small text-secondary mb-1">
                <span>
                  Paso {indice + 1} de {pasos.length}
                </span>
                <span>{paso.titulo}</span>
              </div>
              <div
                className="progress mb-4"
                role="progressbar"
                aria-label="Avance del tutorial"
                aria-valuenow={indice + 1}
                aria-valuemin="1"
                aria-valuemax={pasos.length}
              >
                <div
                  className="progress-bar"
                  style={{
                    width: `${Math.round(((indice + 1) / pasos.length) * 100)}%`,
                  }}
                />
              </div>

              <div className="text-center py-3">
                <i
                  className={`bi ${paso.icono} display-4 texto-aqua`}
                  aria-hidden="true"
                />
                <h3 className="h5 mt-3 mb-2">{paso.titulo}</h3>
                <p className="text-secondary mb-0 mx-auto tutorial-texto">
                  {paso.descripcion}
                </p>
              </div>
            </div>
            <div className="modal-footer justify-content-between">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() =>
                  setIndice((actual) => Math.max(0, actual - 1))
                }
                disabled={indice === 0}
              >
                <i className="bi bi-arrow-left me-1" aria-hidden="true" />
                Anterior
              </button>
              <div className="d-flex flex-wrap gap-2">
                {paso.enlace ? (
                  <Link
                    to={paso.enlace}
                    className="btn btn-outline-marca"
                    onClick={() => alCerrar?.()}
                  >
                    {paso.enlaceTexto || "Ir a la sección"}
                  </Link>
                ) : null}
                {esUltimo ? (
                  <button
                    type="button"
                    className="btn btn-marca"
                    onClick={() => alCerrar?.()}
                  >
                    <i className="bi bi-check-circle me-1" aria-hidden="true" />
                    Finalizar
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-marca"
                    onClick={() =>
                      setIndice((actual) =>
                        Math.min(pasos.length - 1, actual + 1),
                      )
                    }
                  >
                    Siguiente
                    <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
