import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";

const TIPOS = [
  ["", "Todos los tipos"],
  ["postulacion_recibida", "Confirmación al postulante"],
  ["nueva_postulacion", "Aviso de nueva postulación"],
  ["asignacion", "Asignación de solicitud"],
  ["cambio_estado", "Avance del proceso"],
  ["finalizacion", "Cierre del proceso"],
  ["prueba", "Correo de prueba"],
];

const ESTADOS = [
  ["", "Todos los estados"],
  ["enviado", "Enviados"],
  ["error", "Con error"],
  ["omitido", "Omitidos"],
];

const CLASE_ESTADO = {
  enviado: "text-bg-success",
  error: "text-bg-danger",
  omitido: "text-bg-secondary",
};

function fechaHora(valor) {
  if (!valor) return "—";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return fecha.toLocaleString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificacionesPage() {
  const {
    usaApi,
    usuario,
    notificaciones,
    estadoCorreo,
    cargarNotificaciones,
    cargarEstadoCorreo,
    enviarCorreoPrueba,
  } = useApp();
  const [tipo, setTipo] = useState("");
  const [estado, setEstado] = useState("");
  const [destino, setDestino] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  const esEvaluador = usuario?.rol === "EVALUADOR";
  const puedeEnviarPrueba = usuario?.rol === "ANALISTA";

  useEffect(() => {
    if (!usaApi || !usuario || esEvaluador) return undefined;
    let activo = true;
    (async () => {
      setCargando(true);
      setError("");
      try {
        await Promise.all([
          cargarNotificaciones({ limite: 50 }),
          cargarEstadoCorreo(),
        ]);
      } catch (fallo) {
        if (activo) {
          setError(fallo.message || "No fue posible cargar la bitácora.");
        }
      } finally {
        if (activo) setCargando(false);
      }
    })();
    return () => {
      activo = false;
    };
  }, [
    usaApi,
    usuario,
    esEvaluador,
    cargarNotificaciones,
    cargarEstadoCorreo,
  ]);

  const consultar = async (evento) => {
    evento.preventDefault();
    setCargando(true);
    setError("");
    setExito("");
    try {
      await cargarNotificaciones({
        tipo,
        estado,
        limite: 50,
      });
    } catch (fallo) {
      setError(fallo.message || "No fue posible cargar la bitácora.");
    } finally {
      setCargando(false);
    }
  };

  const limpiar = async () => {
    setTipo("");
    setEstado("");
    setCargando(true);
    setError("");
    setExito("");
    try {
      await cargarNotificaciones({ limite: 50 });
    } catch (fallo) {
      setError(fallo.message || "No fue posible cargar la bitácora.");
    } finally {
      setCargando(false);
    }
  };

  const probar = async () => {
    setEnviando(true);
    setError("");
    setExito("");
    try {
      const registro = await enviarCorreoPrueba(destino.trim());
      setExito(
        `Correo de prueba enviado a ${registro.destinatario}. ID de Resend: ${registro.proveedorId || "sin ID"}.`,
      );
      setDestino("");
    } catch (fallo) {
      setError(fallo.message || "No fue posible enviar el correo de prueba.");
    } finally {
      setEnviando(false);
    }
  };

  const resumen = notificaciones.reduce(
    (acumulado, correo) => {
      acumulado[correo.estado] = (acumulado[correo.estado] || 0) + 1;
      return acumulado;
    },
    { enviado: 0, error: 0, omitido: 0 },
  );

  return (
    <>
      <header className="encabezado-pagina mb-3">
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
          <div>
            <span className="eyebrow">
              <i className="bi bi-envelope-paper" aria-hidden="true" />
              Notificaciones transaccionales
            </span>
            <h1 className="h3 mb-1">Correos enviados con Resend</h1>
            <p className="text-secondary mb-0">
              Bitácora verificable de confirmaciones, avisos de postulación,
              asignaciones, avances y cierres. Los correos nunca incluyen
              currículums ni informes confidenciales adjuntos.
            </p>
          </div>
          <div className="d-flex flex-column align-items-lg-end gap-2">
            <span
              className={`badge-vc ${
                estadoCorreo?.configurado
                  ? "estado-publicada"
                  : "estado-borrador"
              }`}
            >
              <i className="bi bi-send-check" aria-hidden="true" />
              {estadoCorreo?.configurado
                ? "Resend operativo"
                : "Resend sin configurar"}
            </span>
            {estadoCorreo?.modoPrueba ? (
              <small className="text-secondary text-lg-end">
                Modo demostración: los envíos se redirigen a{" "}
                <strong>{estadoCorreo.destinatarioPrueba}</strong>
              </small>
            ) : null}
          </div>
        </div>
      </header>

      {!usaApi ? (
        <div className="alert alert-info d-flex align-items-center gap-2">
          <i className="bi bi-plug" aria-hidden="true" />
          Conecta el backend (`backend/npm run dev`) para consultar la bitácora
          real de correos enviados por Resend.
        </div>
      ) : null}

      {usaApi && esEvaluador ? (
        <div className="alert alert-warning d-flex align-items-center gap-2">
          <i className="bi bi-shield-lock" aria-hidden="true" />
          La bitácora de correos está disponible para ANALISTA y JEFATURA.
        </div>
      ) : null}

      {error ? (
        <div className="alert alert-danger py-2" role="alert">
          <i className="bi bi-exclamation-circle me-1" aria-hidden="true" />
          {error}
        </div>
      ) : null}

      {exito ? (
        <div className="alert alert-success py-2" role="status">
          <i className="bi bi-check-circle me-1" aria-hidden="true" />
          {exito}
        </div>
      ) : null}

      {usaApi && !esEvaluador ? (
        <>
          <div className="row g-3 mb-3">
            <div className="col-6 col-lg-3">
              <div className="card tarjeta-vc h-100">
                <div className="card-body py-3">
                  <span className="text-secondary small">Enviados</span>
                  <p className="h4 mb-0 text-success">{resumen.enviado}</p>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card tarjeta-vc h-100">
                <div className="card-body py-3">
                  <span className="text-secondary small">Con error</span>
                  <p className="h4 mb-0 text-danger">{resumen.error}</p>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card tarjeta-vc h-100">
                <div className="card-body py-3">
                  <span className="text-secondary small">Omitidos</span>
                  <p className="h4 mb-0 text-secondary">{resumen.omitido}</p>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card tarjeta-vc h-100">
                <div className="card-body py-3">
                  <span className="text-secondary small">Registros visibles</span>
                  <p className="h4 mb-0">{notificaciones.length}</p>
                </div>
              </div>
            </div>
          </div>

          <form
            className="card tarjeta-vc mb-3"
            onSubmit={consultar}
            aria-label="Filtros de notificaciones"
          >
            <div className="card-body">
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-4">
                  <label className="form-label small" htmlFor="filtro-tipo">
                    Tipo de correo
                  </label>
                  <select
                    id="filtro-tipo"
                    className="form-select"
                    value={tipo}
                    onChange={(evento) => setTipo(evento.target.value)}
                  >
                    {TIPOS.map(([valor, etiqueta]) => (
                      <option key={valor || "todos"} value={valor}>
                        {etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-3">
                  <label className="form-label small" htmlFor="filtro-estado">
                    Estado
                  </label>
                  <select
                    id="filtro-estado"
                    className="form-select"
                    value={estado}
                    onChange={(evento) => setEstado(evento.target.value)}
                  >
                    {ESTADOS.map(([valor, etiqueta]) => (
                      <option key={valor || "todos"} value={valor}>
                        {etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-5 d-flex gap-2">
                  <button
                    type="submit"
                    className="btn btn-marca"
                    disabled={cargando}
                  >
                    <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
                    {cargando ? "Consultando…" : "Actualizar"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={limpiar}
                    disabled={cargando}
                  >
                    Limpiar filtros
                  </button>
                </div>
              </div>
            </div>
          </form>

          {puedeEnviarPrueba ? (
            <div className="card tarjeta-vc mb-3">
              <div className="card-body">
                <h2 className="h6 mb-2">
                  <i className="bi bi-envelope-check me-1" aria-hidden="true" />
                  Verificar integración con Resend
                </h2>
                <p className="text-secondary small mb-3">
                  Envía un correo de prueba real y revisa el ID entregado por
                  Resend en la bitácora. Si dejas el destinatario vacío se usa la
                  casilla configurada en el backend.
                </p>
                <div className="row g-2 align-items-end">
                  <div className="col-12 col-md-6">
                    <label className="form-label small" htmlFor="destino-prueba">
                      Destinatario (opcional)
                    </label>
                    <input
                      id="destino-prueba"
                      type="email"
                      className="form-control"
                      placeholder="correo@dominio.cl"
                      value={destino}
                      onChange={(evento) => setDestino(evento.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <button
                      type="button"
                      className="btn btn-outline-marca"
                      onClick={probar}
                      disabled={enviando}
                    >
                      <i className="bi bi-send me-1" aria-hidden="true" />
                      {enviando ? "Enviando…" : "Enviar correo de prueba"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {notificaciones.length === 0 && !cargando ? (
            <div className="card tarjeta-vc">
              <div className="card-body text-center py-5">
                <i
                  className="bi bi-envelope-open display-5 text-secondary d-block mb-3"
                  aria-hidden="true"
                />
                <h2 className="h5">No hay correos para los filtros elegidos</h2>
                <p className="text-secondary mb-0">
                  Las notificaciones aparecen aquí después de una postulación,
                  asignación, cambio de estado o cierre de proceso.
                </p>
              </div>
            </div>
          ) : (
            <div className="tabla-contenedor">
              <div className="table-responsive">
                <table className="table tabla-vc align-middle">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Destinatario</th>
                      <th>Asunto</th>
                      <th>Estado</th>
                      <th>Proveedor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notificaciones.map((correo) => (
                      <tr key={correo.id}>
                        <td className="small">{fechaHora(correo.creadoEn)}</td>
                        <td>
                          <span className="fw-semibold d-block">
                            {correo.etiqueta || correo.tipo}
                          </span>
                          <span className="small text-secondary">
                            {correo.enviadoPor}
                          </span>
                        </td>
                        <td>
                          <span className="d-block">
                            {correo.destinatario || "—"}
                          </span>
                          {correo.destinatarioOriginal &&
                          correo.destinatarioOriginal !== correo.destinatario ? (
                            <span className="small text-secondary">
                              Original: {correo.destinatarioOriginal}
                            </span>
                          ) : null}
                        </td>
                        <td className="small">{correo.asunto}</td>
                        <td>
                          <span
                            className={`badge ${
                              CLASE_ESTADO[correo.estado] ||
                              "text-bg-secondary"
                            }`}
                          >
                            {correo.estado}
                          </span>
                          {correo.error ? (
                            <span className="d-block small text-danger mt-1">
                              {correo.error}
                            </span>
                          ) : null}
                        </td>
                        <td className="small">
                          <span className="d-block">{correo.proveedor}</span>
                          {correo.proveedorId ? (
                            <code className="small">{correo.proveedorId}</code>
                          ) : (
                            <span className="text-secondary">Sin ID</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </>
  );
}
