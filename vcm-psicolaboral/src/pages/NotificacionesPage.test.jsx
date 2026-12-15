import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import NotificacionesPage from "./NotificacionesPage.jsx";
import {
  USUARIO_DEMO,
  crearServicioFalso,
} from "../test/servicioFalso.js";
import { renderConApi, renderConContexto } from "../test/helpers.jsx";

describe("NotificacionesPage", () => {
  it("muestra la bitácora de Resend con estados e IDs de proveedor", async () => {
    renderConApi(<NotificacionesPage />, { ruta: "/notificaciones" });

    expect(
      await screen.findByText(/Original: valentina\.rojas@correo\.cl/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Correo de prueba · AquaChile Reclutamiento"),
    ).toBeInTheDocument();
    expect(screen.getByText("em_demo_123")).toBeInTheDocument();
    expect(
      screen.getByText("El dominio no está verificado."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Resend operativo/i)).toBeInTheDocument();
    expect(
      screen.getByText(/modo demostración/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/nunca incluyen currículums/i)).toBeInTheDocument();
  });

  it("filtra por tipo y estado, y limpia los filtros", async () => {
    const { servicio } = renderConApi(<NotificacionesPage />, {
      ruta: "/notificaciones",
    });
    await screen.findByText(/Original: valentina\.rojas@correo\.cl/i);

    fireEvent.change(screen.getByLabelText(/tipo de correo/i), {
      target: { value: "prueba" },
    });
    fireEvent.change(screen.getByLabelText(/^estado$/i), {
      target: { value: "error" },
    });
    fireEvent.click(screen.getByRole("button", { name: /actualizar/i }));

    await waitFor(() =>
      expect(servicio.listarNotificaciones).toHaveBeenCalledWith({
        tipo: "prueba",
        estado: "error",
        limite: 50,
      }),
    );

    fireEvent.click(
      screen.getByRole("button", { name: /limpiar filtros/i }),
    );
    await waitFor(() =>
      expect(servicio.listarNotificaciones).toHaveBeenCalledWith({ limite: 50 }),
    );
  });

  it("envía un correo de prueba real y muestra el ID de Resend", async () => {
    const { servicio } = renderConApi(<NotificacionesPage />, {
      ruta: "/notificaciones",
    });
    await screen.findByText(/Original: valentina\.rojas@correo\.cl/i);

    fireEvent.click(
      screen.getByRole("button", { name: /enviar correo de prueba/i }),
    );

    await waitFor(() =>
      expect(servicio.enviarCorreoPrueba).toHaveBeenCalledWith(""),
    );
    expect(
      await screen.findByText(/correo de prueba enviado a/i),
    ).toHaveTextContent(/em_demo_123|sin id/i);
  });

  it("permite indicar un destinatario para la prueba", async () => {
    const { servicio } = renderConApi(<NotificacionesPage />, {
      ruta: "/notificaciones",
    });
    await screen.findByText(/Original: valentina\.rojas@correo\.cl/i);

    fireEvent.change(screen.getByLabelText(/destinatario \(opcional\)/i), {
      target: { value: "otro@correo.cl" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /enviar correo de prueba/i }),
    );

    await waitFor(() =>
      expect(servicio.enviarCorreoPrueba).toHaveBeenCalledWith(
        "otro@correo.cl",
      ),
    );
  });

  it("informa cuando el envío de prueba falla", async () => {
    const servicio = crearServicioFalso({
      enviarCorreoPrueba: vi
        .fn()
        .mockRejectedValue(new Error("Resend rechazó el correo")),
    });
    renderConApi(<NotificacionesPage />, {
      ruta: "/notificaciones",
      servicio,
    });
    await screen.findByText(/Original: valentina\.rojas@correo\.cl/i);

    fireEvent.click(
      screen.getByRole("button", { name: /enviar correo de prueba/i }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Resend rechazó el correo/i,
    );
  });

  it("restringe la bitácora para el perfil evaluador", async () => {
    const servicio = crearServicioFalso({
      refrescarSesion: vi
        .fn()
        .mockResolvedValue({ ...USUARIO_DEMO, rol: "EVALUADOR" }),
    });
    renderConApi(<NotificacionesPage />, {
      ruta: "/notificaciones",
      servicio,
    });

    expect(
      await screen.findByText(/disponible para ANALISTA y JEFATURA/i),
    ).toBeInTheDocument();
    expect(servicio.listarNotificaciones).not.toHaveBeenCalled();
  });

  it("avisa cuando no hay backend conectado", () => {
    renderConContexto(<NotificacionesPage />, { ruta: "/notificaciones" });
    expect(screen.getByText(/conecta el backend/i)).toBeInTheDocument();
  });
});
