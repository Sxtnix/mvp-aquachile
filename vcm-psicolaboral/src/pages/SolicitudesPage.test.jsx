import { useEffect } from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import SolicitudesPage from "./SolicitudesPage.jsx";
import { useApp } from "../context/AppContext.jsx";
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

describe("SolicitudesPage", () => {
  it("muestra el listado de solicitudes visibles para el analista", () => {
    renderConContexto(<SolicitudesPage />, { ruta: "/solicitudes" });
    expect(
      screen.getByRole("heading", { name: /solicitudes de evaluación/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Valentina Rojas")).toBeInTheDocument();
    expect(screen.getByText("Javiera Morales")).toBeInTheDocument();
  });

  it("muestra el aviso de datos simulados", () => {
    renderConContexto(<SolicitudesPage />, { ruta: "/solicitudes" });
    expect(screen.getByText(/datos son ficticios/i)).toBeInTheDocument();
  });

  it("permite alternar entre la vista de lista y el tablero Kanban", () => {
    renderConContexto(<SolicitudesPage />, { ruta: "/solicitudes" });

    const botonKanban = screen.getByRole("button", { name: /kanban/i });
    fireEvent.click(botonKanban);

    expect(botonKanban).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByLabelText("Tablero Kanban de solicitudes")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Columna Pendiente")).toBeInTheDocument();

    const botonLista = screen.getByRole("button", { name: /lista/i });
    fireEvent.click(botonLista);

    expect(botonLista).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Listado de solicitudes")).toBeInTheDocument();
  });

  it("muestra solo las solicitudes asignadas al evaluador", () => {
    renderConContexto(
      <ConPerfil perfil="evaluador">
        <SolicitudesPage />
      </ConPerfil>,
      { ruta: "/solicitudes" }
    );

    expect(
      screen.getByText(
        /estás viendo únicamente las solicitudes asignadas a valeria ospina/i
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Mauricio Alarcón")).toBeInTheDocument();
    expect(screen.queryByText("Francisca Leiva")).not.toBeInTheDocument();
  });
});
