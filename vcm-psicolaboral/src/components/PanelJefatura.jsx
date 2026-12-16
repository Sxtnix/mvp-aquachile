import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ESTADOS_SOLICITUD,
  FAMILIAS_CARGO,
  RESPONSABLES,
} from "../data/catalogos.js";
import {
  cargaPorResponsable,
  casosVencidos,
  solicitudesFiltradas,
} from "../utils/selectores.js";
import { formatFecha, hoyISO } from "../utils/fechas.js";
import BarraFiltros from "./BarraFiltros.jsx";
import BuscadorExpandible from "./BuscadorExpandible.jsx";
import EtiquetaEstado from "./EtiquetaEstado.jsx";

const filtrosVacios = {
  texto: "",
  estado: "",
  familia: "",
  responsable: "",
  desde: "",
  hasta: "",
};

/**
 * Panel de control para la jefatura: filtros del proceso, carga de trabajo por
 * responsable y listado de casos vencidos o atrasados. Es de solo consulta.
 */
export default function PanelJefatura({
  solicitudes = [],
  postulaciones = [],
  obtenerCandidato,
}) {
  const [filtros, setFiltros] = useState(filtrosVacios);

  const cambiar = (campo) => (evento) =>
    setFiltros((actual) => ({ ...actual, [campo]: evento.target.value }));

  const filtradas = solicitudesFiltradas(
    solicitudes,
    filtros,
    obtenerCandidato
  );
  const carga = cargaPorResponsable(filtradas);
  const vencidas = casosVencidos(filtradas);
  const maxActivas = Math.max(1, ...carga.map((fila) => fila.activas));
  const activas = filtradas.filter(
    (solicitud) => solicitud.estado !== "Finalizada"
  ).length;
  const pendientes = filtradas.filter(
    (solicitud) => solicitud.estado === "Pendiente"
  ).length;
  const enCurso = filtradas.filter(
    (solicitud) => solicitud.estado === "En proceso"
  ).length;
  const finalizadas = filtradas.filter(
    (solicitud) => solicitud.estado === "Finalizada"
  ).length;
  const entrevistasAgendadas = filtradas.filter(
    (solicitud) => Boolean(solicitud.fechaEntrevista)
  ).length;
  const hayFiltros = Object.values(filtros).some(Boolean);
  const indicadores = [
    {
      etiqueta: "Postulaciones",
      valor: postulaciones.length,
      icono: "bi-inbox",
    },
    {
      etiqueta: "Pendientes",
      valor: pendientes,
      icono: "bi-hourglass-split",
    },
    {
      etiqueta: "Entrevistas agendadas",
      valor: entrevistasAgendadas,
      icono: "bi-calendar-event",
    },
    { etiqueta: "En curso", valor: enCurso, icono: "bi-arrow-repeat" },
    { etiqueta: "Finalizadas", valor: finalizadas, icono: "bi-check2-circle" },
  ];

  return (
    <section className="mt-4" aria-labelledby="panel-jefatura-titulo">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
        <div>
          <h2 className="h4 mb-1" id="panel-jefatura-titulo">
            <i className="bi bi-graph-up-arrow texto-aqua me-2" aria-hidden="true" />
            Control de gestión de la jefatura
          </h2>
          <p className="small text-secondary mb-0">
            Filtra el proceso, revisa la carga por responsable y detecta casos
            vencidos o atrasados.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <span className="badge-vc estado-en-proceso">
            <i className="bi bi-clipboard-check" aria-hidden="true" />
            {activas} casos activos
          </span>
          <span
            className={`badge-vc ${
              vencidas.length > 0 ? "estado-rechazada" : "estado-finalizada"
            }`}
          >
            <i className="bi bi-exclamation-triangle" aria-hidden="true" />
            {vencidas.length} vencidos
          </span>
        </div>
      </div>

      <div
        className="row g-2 mb-3 indicadores-jefatura"
        aria-label="Indicadores de gestión de la jefatura"
      >
        {indicadores.map((indicador) => (
          <div className="col-6 col-md-4 col-xl" key={indicador.etiqueta}>
            <div className="border rounded p-2 h-100 d-flex align-items-center gap-2">
              <i
                className={`bi ${indicador.icono} texto-aqua fs-5`}
                aria-hidden="true"
              />
              <div>
                <span className="d-block small text-secondary">
                  {indicador.etiqueta}
                </span>
                <strong className="fs-5">{indicador.valor}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>

      <BarraFiltros
        resumen={
          <>
            <i className="bi bi-funnel me-1" aria-hidden="true" />
            {filtradas.length} de {solicitudes.length} solicitudes
            {hayFiltros ? " con filtros aplicados" : " en seguimiento"}
          </>
        }
        hayFiltros={hayFiltros}
        alLimpiar={() => setFiltros(filtrosVacios)}
        etiqueta="Filtros de gestión de la jefatura"
      >
        <BuscadorExpandible
          id="jefatura-texto"
          etiqueta="Buscar candidato o cargo"
          placeholder="Buscar candidato o cargo…"
          valor={filtros.texto}
          alCambiar={cambiar("texto")}
          alLimpiar={() =>
            setFiltros((actual) => ({ ...actual, texto: "" }))
          }
        />

        <div className="barra-filtros-campo">
          <label className="visually-hidden" htmlFor="jefatura-estado">
            Estado
          </label>
          <select
            id="jefatura-estado"
            className="form-select"
            value={filtros.estado}
            onChange={cambiar("estado")}
          >
            <option value="">Todos los estados</option>
            {ESTADOS_SOLICITUD.map((opcion) => (
              <option key={opcion}>{opcion}</option>
            ))}
          </select>
        </div>

        <div className="barra-filtros-campo">
          <label className="visually-hidden" htmlFor="jefatura-familia">
            Familia
          </label>
          <select
            id="jefatura-familia"
            className="form-select"
            value={filtros.familia}
            onChange={cambiar("familia")}
          >
            <option value="">Todas las familias</option>
            {FAMILIAS_CARGO.map((opcion) => (
              <option key={opcion}>{opcion}</option>
            ))}
          </select>
        </div>

        <div className="barra-filtros-campo">
          <label className="visually-hidden" htmlFor="jefatura-responsable">
            Responsable
          </label>
          <select
            id="jefatura-responsable"
            className="form-select"
            value={filtros.responsable}
            onChange={cambiar("responsable")}
          >
            <option value="">Todos los responsables</option>
            {RESPONSABLES.map((opcion) => (
              <option key={opcion}>{opcion}</option>
            ))}
          </select>
        </div>

        <div className="barra-filtros-fechas">
          <div className="barra-filtros-campo">
            <label className="visually-hidden" htmlFor="jefatura-desde">
              Desde
            </label>
            <input
              id="jefatura-desde"
              type="date"
              className="form-control"
              value={filtros.desde}
              onChange={cambiar("desde")}
              aria-label="Fecha de solicitud desde"
            />
          </div>
          <div className="barra-filtros-campo">
            <label className="visually-hidden" htmlFor="jefatura-hasta">
              Hasta
            </label>
            <input
              id="jefatura-hasta"
              type="date"
              className="form-control"
              value={filtros.hasta}
              onChange={cambiar("hasta")}
              aria-label="Fecha de solicitud hasta"
            />
          </div>
        </div>
      </BarraFiltros>

      <div className="row g-3 mt-1">
        <div className="col-12 col-xl-7">
          <div className="card tarjeta-vc h-100">
            <div className="card-body">
              <h3 className="seccion-titulo">
                <i className="bi bi-people" aria-hidden="true" />
                Carga por responsable
              </h3>

              {carga.length === 0 ? (
                <p className="small text-secondary mb-0">
                  No hay solicitudes que coincidan con los filtros.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle tabla-vc mb-0">
                    <thead>
                      <tr>
                        <th>Responsable</th>
                        <th className="text-center">Activas</th>
                        <th className="text-center d-none d-md-table-cell">
                          Pendientes
                        </th>
                        <th className="text-center d-none d-md-table-cell">
                          En proceso
                        </th>
                        <th className="text-center d-none d-lg-table-cell">
                          Finalizadas
                        </th>
                        <th className="text-end">Distribución</th>
                      </tr>
                    </thead>
                    <tbody>
                      {carga.map((fila) => (
                        <tr key={fila.responsable}>
                          <td className="fw-semibold">{fila.responsable}</td>
                          <td className="text-center">
                            <span className="fw-semibold">{fila.activas}</span>
                          </td>
                          <td className="text-center d-none d-md-table-cell">
                            {fila.pendientes}
                          </td>
                          <td className="text-center d-none d-md-table-cell">
                            {fila.enProceso}
                          </td>
                          <td className="text-center d-none d-lg-table-cell">
                            {fila.finalizadas}
                          </td>
                          <td className="text-end" style={{ minWidth: "120px" }}>
                            <div
                              className="progress barra-familia"
                              role="progressbar"
                              aria-label={`Carga de ${fila.responsable}`}
                              aria-valuenow={fila.activas}
                              aria-valuemin="0"
                              aria-valuemax={maxActivas}
                            >
                              <div
                                className="progress-bar"
                                style={{
                                  width: `${Math.round(
                                    (fila.activas / maxActivas) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          <div className="card tarjeta-vc h-100">
            <div className="card-body">
              <h3 className="seccion-titulo">
                <i className="bi bi-exclamation-triangle" aria-hidden="true" />
                Casos vencidos o atrasados
              </h3>

              {vencidas.length === 0 ? (
                <p className="small text-secondary mb-0">
                  <i className="bi bi-check-circle me-1" aria-hidden="true" />
                  No hay casos vencidos con los filtros actuales.
                </p>
              ) : (
                <ul className="list-unstyled mb-0 lista-vencidos">
                  {vencidas.map((solicitud) => {
                    const candidato = obtenerCandidato?.(solicitud.candidatoId);
                    return (
                      <li key={solicitud.id} className="lista-vencidos-item">
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <div>
                            <Link
                              to={`/solicitudes/${solicitud.id}`}
                              className="fw-semibold text-decoration-none"
                            >
                              {candidato?.nombre || "Sin candidato"}
                            </Link>
                            <span className="d-block small text-secondary">
                              {solicitud.cargo} · {solicitud.responsable}
                            </span>
                          </div>
                          <EtiquetaEstado estado={solicitud.estado} />
                        </div>
                        <p className="small text-danger mb-0 mt-1">
                          <i className="bi bi-clock-history me-1" aria-hidden="true" />
                          {solicitud.motivos.join(" · ")}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <p className="small text-secondary mt-2 mb-0">
        <i className="bi bi-info-circle me-1" aria-hidden="true" />
        Se considera vencido todo caso no finalizado cuya entrevista ya pasó o
        que lleva más de 30 días abierto. Última revisión:{" "}
        {formatFecha(hoyISO())}.
      </p>
    </section>
  );
}
