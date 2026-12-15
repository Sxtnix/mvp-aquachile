import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import AvisoSimulacion from "../components/AvisoSimulacion.jsx";
import BandejaSolicitudes from "../components/BandejaSolicitudes.jsx";
import TableroSolicitudes from "../components/TableroSolicitudes.jsx";

export default function SolicitudesPage() {
  const { solicitudesVisibles, veTodasLasSolicitudes, perfil } = useApp();
  const [vista, setVista] = useState("lista");

  return (
    <>
      <header className="encabezado-pagina mb-3">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
          <div>
            <span className="eyebrow">
              <i className="bi bi-inbox" aria-hidden="true" />
              Seguimiento del proceso
            </span>
            <h1 className="h3 mb-1">Solicitudes de evaluación</h1>
            <p className="text-secondary mb-0">
              <i className="bi bi-clipboard2-check me-1" aria-hidden="true" />
              {solicitudesVisibles.length} solicitudes visibles para {perfil.rol}
            </p>
          </div>

          <div
            className="btn-group"
            role="group"
            aria-label="Vista de solicitudes"
          >
            <button
              type="button"
              className={`btn btn-sm ${
                vista === "lista" ? "btn-marca" : "btn-outline-secondary"
              }`}
              onClick={() => setVista("lista")}
              aria-pressed={vista === "lista"}
            >
              <i className="bi bi-list-ul me-1" aria-hidden="true" />
              Lista
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                vista === "kanban" ? "btn-marca" : "btn-outline-secondary"
              }`}
              onClick={() => setVista("kanban")}
              aria-pressed={vista === "kanban"}
            >
              <i className="bi bi-kanban me-1" aria-hidden="true" />
              Kanban
            </button>
          </div>
        </div>
      </header>

      <AvisoSimulacion />

      {veTodasLasSolicitudes ? null : (
        <div className="alert alert-info d-flex align-items-center gap-2 small">
          <i className="bi bi-funnel" aria-hidden="true" />
          Estás viendo únicamente las solicitudes asignadas a {perfil.nombre}.
        </div>
      )}

      {vista === "kanban" ? (
        <TableroSolicitudes solicitudes={solicitudesVisibles} />
      ) : (
        <BandejaSolicitudes
          solicitudes={solicitudesVisibles}
          titulo="Listado de solicitudes"
        />
      )}
    </>
  );
}
