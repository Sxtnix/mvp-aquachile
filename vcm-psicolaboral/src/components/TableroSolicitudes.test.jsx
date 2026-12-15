import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import TableroSolicitudes from "./TableroSolicitudes.jsx";
import { useApp } from "../context/AppContext.jsx";
import { solicitudesIniciales } from "../data/datosIniciales.js";
import { renderConContexto } from "../test/helpers.jsx";

function ConPerfil({ perfil, children }) {
  const { dispatch, perfilActivo } = useApp();

  useEffect(() => {
    if (perfilActivo !== perfil) {
      dispatch({ type: "cambiar-perfil", perfil });
    }
  }, [dispatch, perfil, perfilActivo]);

  if (perfilActivo !== perfil) return null;
  return children;
}

function TableroConContexto({ perfil }) {
  const { solicitudes } = useApp();

  return (
    <ConPerfil perfil={perfil}>
      <TableroSolicitudes solicitudes={solicitudes} />
    </ConPerfil>
  );
}

describe("TableroSolicitudes", () => {
  it("renderiza las tres columnas con sus tarjetas y contadores", () => {
    renderConContexto(<TableroSolicitudes solicitudes={solicitudesIniciales} />, {
      ruta: "/solicitudes",
    });

    expect(screen.getByLabelText("Columna Pendiente")).toBeInTheDocument();
    expect(screen.getByLabelText("Columna En proceso")).toBeInTheDocument();
    expect(screen.getByLabelText("Columna Finalizada")).toBeInTheDocument();

    expect(screen.getByText("Valentina Rojas")).toBeInTheDocument();
    expect(screen.getByText("Mauricio Alarcón")).toBeInTheDocument();
    expect(screen.getByText("Javiera Morales")).toBeInTheDocument();

    expect(screen.getAllByLabelText("3 solicitudes")).toHaveLength(2);
    expect(screen.getByLabelText("2 solicitudes")).toBeInTheDocument();
  });

  it("mantiene el tablero en modo consulta para el analista", () => {
    renderConContexto(<TableroSolicitudes solicitudes={solicitudesIniciales} />, {
      ruta: "/solicitudes",
    });

    expect(screen.queryByLabelText(/^mover /i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/puede consultar el tablero, pero no mover tarjetas/i)
    ).toBeInTheDocument();
  });

  it("permite al evaluador mover una tarjeta entre columnas", () => {
    renderConContexto(<TableroConContexto perfil="evaluador" />, {
      ruta: "/solicitudes",
    });

    const selector = screen.getByLabelText("Mover Mauricio Alarcón");
    fireEvent.change(selector, { target: { value: "Finalizada" } });

    const columnaFinalizada = screen.getByLabelText("Columna Finalizada");
    expect(
      within(columnaFinalizada).getByText("Mauricio Alarcón")
    ).toBeInTheDocument();
  });

  it("muestra el estado vacío de una columna sin solicitudes", () => {
    renderConContexto(
      <TableroSolicitudes solicitudes={[solicitudesIniciales[0]]} />,
      { ruta: "/solicitudes" }
    );

    expect(screen.getAllByText(/sin solicitudes en esta etapa/i)).toHaveLength(2);
  });

  it("muestra valores por defecto cuando faltan datos en la tarjeta", () => {
    renderConContexto(
      <TableroSolicitudes
        solicitudes={[
          {
            id: 99,
            candidatoId: 999,
            cargo: "Cargo sin candidato",
            familia: "Profesional A",
            estado: "Pendiente",
            prioridad: "Urgente",
          },
          {
            id: 100,
            candidatoId: 998,
            cargo: "Cargo sin prioridad",
            familia: "Profesional A",
            estado: "Pendiente",
          },
        ]}
      />,
      { ruta: "/solicitudes" }
    );

    expect(screen.getAllByText("Sin candidato")).toHaveLength(2);
    expect(screen.getAllByText(/sin responsable/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/sin entrevista/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Urgente")).toBeInTheDocument();
  });

  it("ignora el arrastre cuando el perfil es de solo consulta", () => {
    renderConContexto(
      <TableroSolicitudes solicitudes={solicitudesIniciales} />,
      { ruta: "/solicitudes" }
    );

    const dataTransfer = {
      setData: vi.fn(),
      getData: () => "2",
      effectAllowed: "",
    };
    const tarjeta = screen.getByLabelText("Solicitud de Mauricio Alarcón");
    const columnaPendiente = screen.getByLabelText("Columna Pendiente");
    const columnaFinalizada = screen.getByLabelText("Columna Finalizada");

    fireEvent.dragStart(tarjeta, { dataTransfer });
    fireEvent.dragOver(columnaPendiente, { dataTransfer });
    fireEvent.drop(columnaFinalizada, { dataTransfer });

    expect(dataTransfer.setData).not.toHaveBeenCalled();
    expect(
      within(columnaFinalizada).queryByText("Mauricio Alarcón")
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByLabelText("Columna En proceso")).getByText(
        "Mauricio Alarcón"
      )
    ).toBeInTheDocument();
  });

  it("permite mover tarjetas arrastrando y soltando en otra columna", () => {
    renderConContexto(<TableroConContexto perfil="evaluador" />, {
      ruta: "/solicitudes",
    });

    const datos = new Map();
    const dataTransfer = {
      setData: (tipo, valor) => datos.set(tipo, valor),
      getData: (tipo) => datos.get(tipo) ?? "",
      effectAllowed: "",
    };
    const tarjeta = screen.getByLabelText("Solicitud de Mauricio Alarcón");
    const columnaFinalizada = screen.getByLabelText("Columna Finalizada");

    fireEvent.dragStart(tarjeta, { dataTransfer });
    expect(datos.get("text/plain")).toBe("2");

    fireEvent.dragOver(columnaFinalizada, { dataTransfer });
    fireEvent.drop(columnaFinalizada, { dataTransfer });

    expect(
      within(columnaFinalizada).getByText("Mauricio Alarcón")
    ).toBeInTheDocument();
  });

  it("ignora sueltes sin identificador o con una solicitud inexistente", () => {
    renderConContexto(<TableroConContexto perfil="evaluador" />, {
      ruta: "/solicitudes",
    });

    const columnaFinalizada = screen.getByLabelText("Columna Finalizada");
    const sinId = { setData: vi.fn(), getData: () => "", effectAllowed: "" };
    fireEvent.dragOver(columnaFinalizada, { dataTransfer: sinId });
    fireEvent.drop(columnaFinalizada, { dataTransfer: sinId });

    const inexistente = {
      setData: vi.fn(),
      getData: () => "9999",
      effectAllowed: "",
    };
    fireEvent.drop(columnaFinalizada, { dataTransfer: inexistente });

    expect(
      within(columnaFinalizada).queryByText("Mauricio Alarcón")
    ).not.toBeInTheDocument();
  });
});
