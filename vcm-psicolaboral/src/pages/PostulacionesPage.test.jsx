import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import PostulacionesPage from "./PostulacionesPage.jsx";
import { crearServicioFalso, DATOS_DEMO } from "../test/servicioFalso.js";
import { renderConApi, renderConContexto } from "../test/helpers.jsx";

function datosConDocumentos() {
  return {
    ...DATOS_DEMO,
    postulaciones: [
      {
        ...DATOS_DEMO.postulaciones[0],
        tieneInforme: true,
        tieneTranscripcion: true,
        documentos: {
          informe: {
            id: 11,
            tipo: "informe",
            nombreOriginal: "informe-psicolaboral.pdf",
            mime: "application/pdf",
            tamano: 1024,
            autorizacionTranscripcion: false,
            subidoPor: "Camila Reyes",
            subidoEn: "2026-12-15T18:00:00.000Z",
          },
          transcripcion: {
            id: 12,
            tipo: "transcripcion",
            nombreOriginal: "notas-entrevista.txt",
            mime: "text/plain",
            tamano: 512,
            autorizacionTranscripcion: true,
            subidoPor: "Valeria Ospina",
            subidoEn: "2026-12-15T18:05:00.000Z",
          },
        },
      },
    ],
  };
}

async function abrirCarpeta() {
  await screen.findByText("AQ-2026-ABC123");
  fireEvent.click(screen.getByRole("button", { name: /ver carpeta/i }));
  return screen.findByRole("region", {
    name: /carpeta privada de aq-2026-abc123/i,
  });
}

let clickOriginal;

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:curriculum");
  URL.revokeObjectURL = vi.fn();
  clickOriginal = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = vi.fn();
});

afterEach(() => {
  HTMLAnchorElement.prototype.click = clickOriginal;
});

describe("PostulacionesPage", () => {
  it("lista las postulaciones con su carpeta y candidato", async () => {
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones" });

    expect(await screen.findByText("AQ-2026-ABC123")).toBeInTheDocument();
    expect(screen.getByText("Valentina Rojas")).toBeInTheDocument();
    expect(screen.getByText("Analista de Calidad")).toBeInTheDocument();
    expect(
      screen.getByText("CV-2026-000005-VALENTINA-ROJAS"),
    ).toBeInTheDocument();
    expect(screen.getByText(/acceso restringido/i)).toBeInTheDocument();
  });

  it("filtra por folio o candidato y limpia la búsqueda", async () => {
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones" });
    await screen.findByText("AQ-2026-ABC123");

    const buscador = screen.getByRole("searchbox", {
      name: /buscar postulación/i,
    });
    fireEvent.change(buscador, {
      target: { value: "valentina" },
    });
    expect(screen.getByText("AQ-2026-ABC123")).toBeInTheDocument();

    fireEvent.change(buscador, {
      target: { value: "no-existe" },
    });
    expect(
      screen.getByText(/aún no hay postulaciones para mostrar/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /limpiar filtros/i }));
    expect(screen.getByText("AQ-2026-ABC123")).toBeInTheDocument();
  });

  it("descarga el currículum privado con el nombre original", async () => {
    const { servicio } = renderConApi(<PostulacionesPage />, {
      ruta: "/postulaciones",
    });
    await screen.findByText("AQ-2026-ABC123");

    fireEvent.click(
      screen.getByRole("button", { name: /cv-valentina\.pdf/i }),
    );

    await waitFor(() =>
      expect(servicio.descargarCv).toHaveBeenCalledWith(5),
    );
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  it("informa cuando la descarga falla", async () => {
    const servicio = crearServicioFalso({
      descargarCv: vi.fn().mockRejectedValue(new Error("sin permisos")),
    });
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones", servicio });
    await screen.findByText("AQ-2026-ABC123");

    fireEvent.click(
      screen.getByRole("button", { name: /cv-valentina\.pdf/i }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/sin permisos/i);
  });

  it("avisa cuando se usa el modo demostración sin backend", () => {
    renderConContexto(<PostulacionesPage />, { ruta: "/postulaciones" });
    expect(screen.getByText(/conecta el backend/i)).toBeInTheDocument();
    expect(
      screen.getByText(/aún no hay postulaciones para mostrar/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/acceso restringido/i)).toBeInTheDocument();
  });

  it("abre y cierra la carpeta privada con currículum, informe y transcripción", async () => {
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones" });
    const panel = await abrirCarpeta();

    expect(panel).toBeInTheDocument();
    expect(
      within(panel).getByRole("heading", { name: "Currículum" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("heading", { name: "Informe psicolaboral" }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("heading", {
        name: "Transcripción / notas de entrevista",
      }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(
        /aún no se ha cargado el informe psicolaboral/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText(
        /aún no hay transcripción ni notas de entrevista/i,
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /ocultar carpeta/i }));
    expect(
      screen.queryByRole("region", {
        name: /carpeta privada de aq-2026-abc123/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("valida y sube informe y transcripción autorizada", async () => {
    const { servicio } = renderConApi(<PostulacionesPage />, {
      ruta: "/postulaciones",
    });
    await abrirCarpeta();

    fireEvent.click(screen.getByRole("button", { name: /^subir informe$/i }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        /selecciona un archivo para el informe/i,
      ),
    );

    const grande = new File(["x"], "grande.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(grande, "size", { value: 6 * 1024 * 1024 });
    fireEvent.change(screen.getByLabelText(/subir informe/i), {
      target: { files: [grande] },
    });
    fireEvent.click(screen.getByRole("button", { name: /^subir informe$/i }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/5 MB/i),
    );

    const informe = new File(["%PDF-1.4"], "informe.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText(/subir informe/i), {
      target: { files: [informe] },
    });
    fireEvent.click(screen.getByRole("button", { name: /^subir informe$/i }));
    await waitFor(() =>
      expect(servicio.subirDocumentoPostulacion).toHaveBeenCalledWith(5, {
        tipo: "informe",
        archivo: informe,
        autorizacionTranscripcion: false,
      }),
    );
    expect(
      await screen.findByText(
        /informe psicolaboral guardado en la carpeta privada/i,
      ),
    ).toBeInTheDocument();

    const transcripcion = new File(["notas"], "notas.txt", {
      type: "text/plain",
    });
    fireEvent.change(screen.getByLabelText(/subir transcripción/i), {
      target: { files: [transcripcion] },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /^subir transcripción$/i }),
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/autorización/i),
    );
    expect(servicio.subirDocumentoPostulacion).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText(/cuento con autorización/i));
    fireEvent.click(
      screen.getByRole("button", { name: /^subir transcripción$/i }),
    );
    await waitFor(() =>
      expect(servicio.subirDocumentoPostulacion).toHaveBeenCalledWith(5, {
        tipo: "transcripcion",
        archivo: transcripcion,
        autorizacionTranscripcion: true,
      }),
    );
    expect(
      await screen.findByText(
        /transcripción guardada con autorización registrada/i,
      ),
    ).toBeInTheDocument();
  });

  it("muestra el error del backend al subir un documento", async () => {
    const servicio = crearServicioFalso({
      subirDocumentoPostulacion: vi
        .fn()
        .mockRejectedValue(new Error("Formato no permitido.")),
    });
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones", servicio });
    await abrirCarpeta();

    const archivo = new File(["x"], "informe.exe");
    fireEvent.change(screen.getByLabelText(/subir informe/i), {
      target: { files: [archivo] },
    });
    fireEvent.click(screen.getByRole("button", { name: /^subir informe$/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /formato no permitido/i,
    );
  });

  it("descarga currículum, informe y transcripción desde la carpeta", async () => {
    const servicio = crearServicioFalso({
      cargarTodo: vi.fn().mockResolvedValue(datosConDocumentos()),
    });
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones", servicio });
    await abrirCarpeta();

    expect(screen.getByText("informe-psicolaboral.pdf")).toBeInTheDocument();
    expect(screen.getByText("notas-entrevista.txt")).toBeInTheDocument();
    expect(screen.getByText(/autorización registrada/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /descargar informe/i }));
    await waitFor(() =>
      expect(servicio.descargarDocumentoPostulacion).toHaveBeenCalledWith(
        5,
        "informe",
      ),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /descargar transcripción/i }),
    );
    await waitFor(() =>
      expect(servicio.descargarDocumentoPostulacion).toHaveBeenCalledWith(
        5,
        "transcripcion",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: /descargar cv/i }));
    await waitFor(() => expect(servicio.descargarCv).toHaveBeenCalledWith(5));
    expect(URL.createObjectURL).toHaveBeenCalled();
  });

  it("informa cuando falla la descarga de un documento", async () => {
    const servicio = crearServicioFalso({
      cargarTodo: vi.fn().mockResolvedValue(datosConDocumentos()),
      descargarDocumentoPostulacion: vi
        .fn()
        .mockRejectedValue(new Error("sin permisos")),
    });
    renderConApi(<PostulacionesPage />, { ruta: "/postulaciones", servicio });
    await abrirCarpeta();

    fireEvent.click(screen.getByRole("button", { name: /descargar informe/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/sin permisos/i);
  });
});
