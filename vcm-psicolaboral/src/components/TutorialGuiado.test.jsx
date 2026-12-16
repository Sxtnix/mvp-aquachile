import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TutorialGuiado from "./TutorialGuiado.jsx";
import App from "../App.jsx";
import { renderConApi } from "../test/helpers.jsx";

function pintar(props = {}) {
  const alCerrar = props.alCerrar ?? vi.fn();
  const resultado = render(
    <MemoryRouter>
      <TutorialGuiado perfil="analista" abierto alCerrar={alCerrar} {...props} />
    </MemoryRouter>,
  );
  return { ...resultado, alCerrar };
}

describe("TutorialGuiado", () => {
  it("no muestra el diálogo cuando está cerrado", () => {
    render(
      <MemoryRouter>
        <TutorialGuiado perfil="analista" abierto={false} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("recorre los pasos del analista, permite volver y finalizar", () => {
    const { alCerrar } = pintar();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /tutorial guiado · analista de reclutamiento/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 5")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Revisa el dashboard" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: /avance del tutorial/i }),
    ).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByRole("button", { name: /anterior/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    expect(screen.getByText("Paso 2 de 5")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Gestiona candidatos y ofertas",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /anterior/i }));
    expect(screen.getByText("Paso 1 de 5")).toBeInTheDocument();

    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    }
    expect(screen.getByText("Paso 5 de 5")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /siguiente/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /finalizar/i }));
    expect(alCerrar).toHaveBeenCalledTimes(1);
  });

  it("adapta los pasos al perfil y cierra al usar un enlace", () => {
    const { alCerrar } = pintar({ perfil: "evaluador" });
    expect(
      screen.getByRole("heading", {
        name: /tutorial guiado · profesional evaluador/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Revisa tu bandeja de evaluaciones",
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: /ir a mi bandeja/i }));
    expect(alCerrar).toHaveBeenCalled();

    const jefatura = pintar({ perfil: "jefatura" });
    expect(
      screen.getByRole("heading", { name: /tutorial guiado · jefatura/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Supervisa el proceso completo",
      }),
    ).toBeInTheDocument();
    jefatura.unmount();

    pintar({ perfil: "desconocido" });
    expect(
      screen.getByRole("heading", {
        name: /tutorial guiado · analista de reclutamiento/i,
      }),
    ).toBeInTheDocument();
  });

  it("cubre el paso sin enlace y cierra con Escape o el botón superior", () => {
    const { alCerrar } = pintar({ perfil: "evaluador" });
    for (let i = 0; i < 3; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: /siguiente/i }));
    }
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Protege los antecedentes",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /ir a/i }),
    ).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "a" });
    expect(alCerrar).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(alCerrar).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: /cerrar tutorial/i }),
    );
    expect(alCerrar).toHaveBeenCalledTimes(2);
  });

  it("se abre y cierra desde el layout interno", async () => {
    renderConApi(<App />, { ruta: "/" });
    await screen.findByRole("heading", { name: "Dashboard" });

    fireEvent.click(
      screen.getByRole("button", { name: /tutorial guiado/i }),
    );
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /tutorial guiado · analista de reclutamiento/i,
      }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /cerrar tutorial/i }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
