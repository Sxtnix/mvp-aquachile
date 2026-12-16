import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import PanelJefatura from "./PanelJefatura.jsx";
import { candidatosIniciales } from "../data/datosIniciales.js";
import { hoyISO } from "../utils/fechas.js";
import { renderConContexto } from "../test/helpers.jsx";

const obtenerCandidato = (id) =>
  candidatosIniciales.find((candidato) => candidato.id === Number(id));

const solicitudes = [
  {
    id: 1,
    candidatoId: 1,
    cargo: "Analista de Calidad",
    familia: "Profesional A",
    estado: "Pendiente",
    responsable: "Valeria Ospina",
    fechaSolicitud: "2020-01-01",
    fechaEntrevista: "2020-02-01",
  },
  {
    id: 2,
    candidatoId: 2,
    cargo: "Técnico de Mantenimiento",
    familia: "Técnico A",
    estado: "En proceso",
    responsable: "Valeria Ospina",
    fechaSolicitud: "2020-01-02",
    fechaEntrevista: "",
  },
  {
    id: 3,
    candidatoId: 3,
    cargo: "Jefe de Turno",
    familia: "Jefatura",
    estado: "Finalizada",
    responsable: "Héctor Bustos",
    fechaSolicitud: "2020-01-03",
    fechaEntrevista: "2020-02-03",
  },
  {
    id: 4,
    candidatoId: 4,
    cargo: "Operario de Planta",
    familia: "Operario Calificado",
    estado: "Pendiente",
    responsable: "Héctor Bustos",
    fechaSolicitud: hoyISO(),
    fechaEntrevista: "",
  },
];

function pintar(datos = solicitudes, postulaciones = []) {
  return renderConContexto(
    <PanelJefatura
      solicitudes={datos}
      postulaciones={postulaciones}
      obtenerCandidato={obtenerCandidato}
    />,
    { ruta: "/" }
  );
}

describe("PanelJefatura", () => {
  it("muestra la carga por responsable y los casos vencidos", () => {
    pintar();

    expect(
      screen.getByRole("heading", { name: /control de gestión de la jefatura/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /carga por responsable/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /casos vencidos o atrasados/i })
    ).toBeInTheDocument();

    expect(screen.getByText("3 casos activos")).toBeInTheDocument();
    expect(screen.getByText("2 vencidos")).toBeInTheDocument();

    const tabla = screen.getByRole("table");
    expect(within(tabla).getByText("Valeria Ospina")).toBeInTheDocument();
    expect(within(tabla).getByText("Héctor Bustos")).toBeInTheDocument();

    expect(screen.getByText("Valentina Rojas")).toBeInTheDocument();
    expect(screen.getByText("Mauricio Alarcón")).toBeInTheDocument();
    expect(screen.queryByText("Francisca Leiva")).not.toBeInTheDocument();
  });

  it("filtra la carga y los vencidos por responsable", () => {
    pintar();

    fireEvent.change(screen.getByLabelText("Responsable"), {
      target: { value: "Héctor Bustos" },
    });

    const tabla = screen.getByRole("table");
    expect(within(tabla).getByText("Héctor Bustos")).toBeInTheDocument();
    expect(within(tabla).queryByText("Valeria Ospina")).not.toBeInTheDocument();
    expect(
      screen.getByText(/no hay casos vencidos con los filtros actuales/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/2 de 4 solicitudes con filtros aplicados/i)).toBeInTheDocument();
  });

  it("filtra por estado y actualiza los indicadores", () => {
    pintar();

    fireEvent.change(screen.getByLabelText("Estado"), {
      target: { value: "Finalizada" },
    });

    expect(screen.getByText("0 casos activos")).toBeInTheDocument();
    expect(screen.getByText("0 vencidos")).toBeInTheDocument();
    expect(
      screen.getByText(/no hay casos vencidos con los filtros actuales/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/1 de 4 solicitudes con filtros aplicados/i)).toBeInTheDocument();
  });

  it("muestra los estados vacíos cuando el texto no coincide", () => {
    pintar();

    fireEvent.change(screen.getByLabelText(/buscar candidato o cargo/i), {
      target: { value: "no-existe-esteelemento" },
    });

    expect(
      screen.getByText(/no hay solicitudes que coincidan con los filtros/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no hay casos vencidos con los filtros actuales/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/0 de 4 solicitudes con filtros aplicados/i)).toBeInTheDocument();
  });

  it("limpia los filtros y recupera todos los registros", () => {
    pintar();

    fireEvent.change(screen.getByLabelText("Responsable"), {
      target: { value: "Héctor Bustos" },
    });
    fireEvent.click(screen.getByRole("button", { name: /limpiar filtros/i }));

    expect(screen.getByText(/4 de 4 solicitudes en seguimiento/i)).toBeInTheDocument();
    expect(screen.getByText("3 casos activos")).toBeInTheDocument();
    expect(screen.getByText("2 vencidos")).toBeInTheDocument();
  });

  it("muestra indicadores de postulaciones, pendientes, entrevistas, en curso y finalizadas", () => {
    pintar(solicitudes, [{ id: 5, folio: "AQ-1" }]);
    const region = screen.getByLabelText(
      /indicadores de gestión de la jefatura/i,
    );
    const valor = (etiqueta) =>
      within(region).getByText(etiqueta).parentElement.querySelector("strong")
        .textContent;

    expect(valor("Postulaciones")).toBe("1");
    expect(valor("Pendientes")).toBe("2");
    expect(valor("Entrevistas agendadas")).toBe("2");
    expect(valor("En curso")).toBe("1");
    expect(valor("Finalizadas")).toBe("1");

    fireEvent.change(screen.getByLabelText("Estado"), {
      target: { value: "Finalizada" },
    });
    expect(valor("Pendientes")).toBe("0");
    expect(valor("Entrevistas agendadas")).toBe("1");
    expect(valor("En curso")).toBe("0");
    expect(valor("Finalizadas")).toBe("1");
  });

  it("limpia solo el texto del buscador", () => {
    pintar();

    const buscador = screen.getByLabelText(/buscar candidato o cargo/i);
    fireEvent.change(buscador, { target: { value: "Valentina" } });
    expect(
      screen.getByText(/1 de 4 solicitudes con filtros aplicados/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /limpiar buscar candidato o cargo/i })
    );

    expect(buscador).toHaveValue("");
    expect(
      screen.getByText(/4 de 4 solicitudes en seguimiento/i)
    ).toBeInTheDocument();
  });
});
