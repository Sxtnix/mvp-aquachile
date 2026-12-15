import { diasEntre, hoyISO } from "./fechas.js";
import { ESTADOS_SOLICITUD } from "../data/catalogos.js";

export function contarPorEstado(solicitudes, estado) {
  return solicitudes.filter((solicitud) => solicitud.estado === estado).length;
}

export function resumenEstados(solicitudes) {
  return ESTADOS_SOLICITUD.map((estado) => ({
    estado,
    cantidad: contarPorEstado(solicitudes, estado),
  }));
}

export function promedioDiasInforme(solicitudes) {
  const cerradas = solicitudes.filter(
    (solicitud) => solicitud.estado === "Finalizada" && solicitud.fechaInforme
  );
  if (cerradas.length === 0) return null;
  const total = cerradas.reduce(
    (suma, solicitud) => suma + (diasEntre(solicitud.fechaSolicitud, solicitud.fechaInforme) ?? 0),
    0
  );
  return Math.round(total / cerradas.length);
}

export function tasaRecomendacion(evaluaciones) {
  const conResultado = evaluaciones.filter(
    (evaluacion) => evaluacion.resultado && evaluacion.resultado !== "Sin resultado"
  );
  if (conResultado.length === 0) return null;
  const aptas = conResultado.filter(
    (evaluacion) => evaluacion.resultado === "Apto"
  ).length;
  return Math.round((aptas / conResultado.length) * 100);
}

export function distribucionPorFamilia(candidatos) {
  const mapa = new Map();
  candidatos.forEach((candidato) => {
    const familia = candidato.familia || "Sin familia";
    mapa.set(familia, (mapa.get(familia) || 0) + 1);
  });
  return [...mapa.entries()]
    .map(([familia, cantidad]) => ({ familia, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad);
}

export function ofertaVigente(oferta, hoy = hoyISO()) {
  if (!oferta || oferta.estado !== "Publicada") return false;
  if (!oferta.fechaCierre) return true;
  return oferta.fechaCierre >= hoy;
}

export function ofertasPublicadas(ofertas = []) {
  return ofertas.filter((oferta) => ofertaVigente(oferta));
}

export function ofertasFiltradas(
  ofertas = [],
  { texto = "", familia = "" } = {}
) {
  const consulta = texto.trim().toLowerCase();
  return ofertasPublicadas(ofertas).filter((oferta) => {
    const coincideTexto =
      !consulta ||
      `${oferta.cargo} ${oferta.ubicacion} ${
        oferta.departamento || oferta.unidad || ""
      }`
        .toLowerCase()
        .includes(consulta);
    const coincideFamilia = !familia || oferta.familia === familia;
    return coincideTexto && coincideFamilia;
  });
}

export function postulacionesDeOferta(solicitudes = [], ofertaId) {
  return solicitudes.filter(
    (solicitud) => solicitud.ofertaId === Number(ofertaId)
  );
}

export function vacantesDisponibles(ofertas = []) {
  return ofertasPublicadas(ofertas).reduce(
    (total, oferta) => total + (Number(oferta.vacantes) || 0),
    0
  );
}

export function resumenPortal(ofertas = [], solicitudes = []) {
  const publicadas = ofertasPublicadas(ofertas);
  const ids = new Set(publicadas.map((oferta) => oferta.id));
  return {
    ofertas: publicadas.length,
    vacantes: publicadas.reduce(
      (total, oferta) => total + (Number(oferta.vacantes) || 0),
      0
    ),
    postulaciones: solicitudes.filter((solicitud) =>
      ids.has(solicitud.ofertaId)
    ).length,
  };
}

export function candidatosFiltrados(candidatos, { texto = "", familia = "", origen = "" } = {}) {
  const consulta = texto.trim().toLowerCase();
  return candidatos.filter((candidato) => {
    const coincideTexto =
      !consulta ||
      `${candidato.nombre} ${candidato.cargo} ${candidato.correo}`
        .toLowerCase()
        .includes(consulta);
    const coincideFamilia = !familia || candidato.familia === familia;
    const coincideOrigen = !origen || candidato.origen === origen;
    return coincideTexto && coincideFamilia && coincideOrigen;
  });
}

export function solicitudesFiltradas(
  solicitudes,
  { texto = "", estado = "", familia = "", responsable = "", desde = "", hasta = "" } = {},
  obtenerCandidato
) {
  const consulta = texto.trim().toLowerCase();
  return solicitudes.filter((solicitud) => {
    const candidato = obtenerCandidato?.(solicitud.candidatoId);
    const coincideTexto =
      !consulta ||
      `${candidato?.nombre ?? ""} ${solicitud.cargo}`
        .toLowerCase()
        .includes(consulta);
    const coincideEstado = !estado || solicitud.estado === estado;
    const coincideFamilia = !familia || solicitud.familia === familia;
    const coincideResponsable =
      !responsable || solicitud.responsable === responsable;
    const coincideDesde = !desde || solicitud.fechaSolicitud >= desde;
    const coincideHasta = !hasta || solicitud.fechaSolicitud <= hasta;
    return (
      coincideTexto &&
      coincideEstado &&
      coincideFamilia &&
      coincideResponsable &&
      coincideDesde &&
      coincideHasta
    );
  });
}

/**
 * Agrupa las solicitudes por responsable para visualizar la carga de trabajo.
 * `activas` considera Pendiente + En proceso, que son los casos que aún
 * requieren gestión del evaluador.
 */
export function cargaPorResponsable(solicitudes = []) {
  const mapa = new Map();
  solicitudes.forEach((solicitud) => {
    const clave = solicitud.responsable || "Sin responsable";
    if (!mapa.has(clave)) {
      mapa.set(clave, {
        responsable: clave,
        pendientes: 0,
        enProceso: 0,
        finalizadas: 0,
        total: 0,
      });
    }
    const fila = mapa.get(clave);
    fila.total += 1;
    if (solicitud.estado === "Pendiente") fila.pendientes += 1;
    else if (solicitud.estado === "En proceso") fila.enProceso += 1;
    else if (solicitud.estado === "Finalizada") fila.finalizadas += 1;
  });

  return [...mapa.values()]
    .map((fila) => ({
      ...fila,
      activas: fila.pendientes + fila.enProceso,
    }))
    .sort(
      (a, b) => b.activas - a.activas || b.total - a.total
    );
}

/**
 * Detecta casos atrasados para la jefatura: solicitudes no finalizadas cuya
 * entrevista ya pasó o que llevan más de 30 días abiertas. Devuelve el motivo
 * para que la interfaz pueda explicar por qué el caso está vencido.
 */
export function casosVencidos(solicitudes = [], hoy = hoyISO()) {
  return solicitudes
    .filter((solicitud) => solicitud.estado !== "Finalizada")
    .map((solicitud) => {
      const diasAbiertos = diasEntre(solicitud.fechaSolicitud, hoy);
      const entrevistaVencida =
        Boolean(solicitud.fechaEntrevista) &&
        solicitud.fechaEntrevista < hoy;
      const antiguedad = (diasAbiertos ?? 0) > 30;
      const motivos = [];
      if (entrevistaVencida) motivos.push("Entrevista vencida");
      if (antiguedad) motivos.push(`${diasAbiertos} días abierta`);
      if (motivos.length === 0) return null;
      return { ...solicitud, diasAbiertos, motivos };
    })
    .filter(Boolean)
    .sort((a, b) => (b.diasAbiertos ?? 0) - (a.diasAbiertos ?? 0));
}
