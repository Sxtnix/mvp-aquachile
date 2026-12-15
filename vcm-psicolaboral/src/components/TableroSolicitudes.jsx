import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { ESTADOS_SOLICITUD } from "../data/catalogos.js";
import { formatFecha, hoyISO } from "../utils/fechas.js";
import EtiquetaEstado from "./EtiquetaEstado.jsx";

const iconoPrioridad = {
  Alta: "bi-exclamation-triangle-fill",
  Media: "bi-dash-circle-fill",
  Baja: "bi-arrow-down-circle-fill",
};

const descripcionColumna = {
  Pendiente: "Recibidas sin evaluación iniciada",
  "En proceso": "Evaluaciones en curso",
  Finalizada: "Procesos cerrados con informe",
};

/**
 * Tablero Kanban de solicitudes. Las columnas representan los estados del
 * proceso. El evaluador puede mover tarjetas arrastrando o usando el selector
 * "Mover"; la jefatura y el analista ven el tablero en modo consulta.
 */
export default function TableroSolicitudes({ solicitudes = [] }) {
  const { obtenerCandidato, dispatch, puede, perfil } = useApp();
  const puedeMover = puede("cambiarEstado");

  const mover = (id, estado) => {
    const solicitud = solicitudes.find((item) => item.id === Number(id));
    if (!solicitud || solicitud.estado === estado) return;
    dispatch({
      type: "cambiar-estado",
      id: solicitud.id,
      estado,
      responsable: perfil.nombre,
      fecha: hoyISO(),
    });
  };

  const alSoltar = (evento, estado) => {
    if (!puedeMover) return;
    evento.preventDefault();
    const id = Number(evento.dataTransfer.getData("text/plain"));
    if (id) mover(id, estado);
  };

  return (
    <section className="mt-4" aria-label="Tablero Kanban de solicitudes">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
        <div>
          <h2 className="h4 mb-1">
            <i className="bi bi-kanban texto-aqua me-2" aria-hidden="true" />
            Tablero por estado
          </h2>
          <p className="small text-secondary mb-0">
            {solicitudes.length} solicitudes en el tablero.
            {puedeMover
              ? " Arrastra una tarjeta o usa el selector para moverla de etapa."
              : " Tu perfil puede consultar el tablero, pero no mover tarjetas."}
          </p>
        </div>
      </div>

      <div className="kanban-tablero">
        {ESTADOS_SOLICITUD.map((estado) => {
          const items = solicitudes.filter(
            (solicitud) => solicitud.estado === estado
          );
          return (
            <section
              key={estado}
              className={`kanban-columna kanban-columna-${estado
                .toLowerCase()
                .replace(/\s+/g, "-")}`}
              aria-label={`Columna ${estado}`}
              onDragOver={(evento) => {
                if (puedeMover) evento.preventDefault();
              }}
              onDrop={(evento) => alSoltar(evento, estado)}
            >
              <header className="kanban-columna-cabecera">
                <div>
                  <EtiquetaEstado estado={estado} />
                  <p className="kanban-columna-descripcion mb-0">
                    {descripcionColumna[estado]}
                  </p>
                </div>
                <span className="kanban-contador" aria-label={`${items.length} solicitudes`}>
                  {items.length}
                </span>
              </header>

              <div className="kanban-lista">
                {items.length === 0 ? (
                  <p className="kanban-vacio">
                    <i className="bi bi-inbox me-1" aria-hidden="true" />
                    Sin solicitudes en esta etapa.
                  </p>
                ) : (
                  items.map((solicitud) => {
                    const candidato = obtenerCandidato(solicitud.candidatoId);
                    const nombre = candidato?.nombre || "Sin candidato";
                    const prioridad = solicitud.prioridad?.toLowerCase();
                    return (
                      <article
                        key={solicitud.id}
                        className="kanban-tarjeta"
                        aria-label={`Solicitud de ${nombre}`}
                        draggable={puedeMover}
                        onDragStart={(evento) => {
                          if (!puedeMover) return;
                          evento.dataTransfer.setData(
                            "text/plain",
                            String(solicitud.id)
                          );
                          evento.dataTransfer.effectAllowed = "move";
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                          <Link
                            to={`/solicitudes/${solicitud.id}`}
                            className="kanban-tarjeta-titulo"
                          >
                            {nombre}
                          </Link>
                          {solicitud.prioridad ? (
                            <span className={`prioridad prioridad-${prioridad}`}>
                              <i
                                className={`bi ${
                                  iconoPrioridad[solicitud.prioridad] ||
                                  "bi-dash-circle"
                                }`}
                                aria-hidden="true"
                              />
                              {solicitud.prioridad}
                            </span>
                          ) : null}
                        </div>

                        <p className="small text-secondary mb-2">
                          <i className="bi bi-briefcase me-1" aria-hidden="true" />
                          {solicitud.cargo}
                        </p>

                        <div className="kanban-meta">
                          <span>
                            <i className="bi bi-person-badge me-1" aria-hidden="true" />
                            {solicitud.responsable || "Sin responsable"}
                          </span>
                          <span>
                            <i className="bi bi-calendar-event me-1" aria-hidden="true" />
                            {solicitud.fechaEntrevista
                              ? formatFecha(solicitud.fechaEntrevista)
                              : "Sin entrevista"}
                          </span>
                        </div>

                        {puedeMover ? (
                          <label className="kanban-mover">
                            <span className="visually-hidden">
                              Mover {nombre}
                            </span>
                            <select
                              className="form-select form-select-sm"
                              aria-label={`Mover ${nombre}`}
                              value={solicitud.estado}
                              onChange={(evento) =>
                                mover(solicitud.id, evento.target.value)
                              }
                            >
                              <option value={solicitud.estado} disabled>
                                {solicitud.estado} (actual)
                              </option>
                              {ESTADOS_SOLICITUD.filter(
                                (opcion) => opcion !== solicitud.estado
                              ).map((opcion) => (
                                <option key={opcion} value={opcion}>
                                  Mover a {opcion}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : null}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
