
import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

// El panel lee de Supabase: usamos un servicio falso para estas pruebas.
vi.mock("./services/solicitudesService", async () =>
  (await import("./test/mockServicioSolicitudes")).crearServicioMock()
);

// Simulamos únicamente la respuesta del servicio de autenticación.
vi.mock("./services/authService", async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    iniciarSesion: vi.fn(async (correo) => {
      sessionStorage.setItem("aquachile_token", "token-de-prueba");
      sessionStorage.setItem(
        "aquachile_usuario",
        JSON.stringify({ correo, rol: "evaluador" })
      );

      return { correo, rol: "evaluador" };
    }),
  };
});

// App usa BrowserRouter, por lo que fijamos la URL antes de renderizar.
function abrirApp(url = "/") {
  window.history.pushState({}, "", url);

  // Las rutas privadas necesitan una sesión válida para acceder.
  if (url.startsWith("/dashboard")) {
    sessionStorage.setItem("aquachile_token", "token-de-prueba");
    sessionStorage.setItem(
      "aquachile_usuario",
      JSON.stringify({
        correo: "ana@aquachile.com",
        rol: "evaluador",
      })
    );
  }

  return render(<App />);
}

describe("App (navegación)", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
    sessionStorage.clear();
  });

  it("la raíz muestra la portada", () => {
    abrirApp("/");

    expect(
      screen.getByRole("heading", {
        name: "Conectamos el talento del Sur de Chile",
      })
    ).toBeInTheDocument();

    expect(screen.getByText("AQUACHILE")).toBeInTheDocument();
  });

  it("el botón LOGIN de la portada lleva al login", async () => {
    abrirApp("/");

    await userEvent.click(screen.getByRole("button", { name: "LOGIN" }));

    expect(
      await screen.findByLabelText("Correo Institucional")
    ).toBeInTheDocument();
  });

  it("el botón FORMULARIO de la portada lleva al formulario de solicitud", async () => {
    abrirApp("/");

    await userEvent.click(screen.getByRole("button", { name: "FORMULARIO" }));

    expect(
      await screen.findByRole("heading", {
        name: "Solicitud de Evaluación Psicolaboral",
      })
    ).toBeInTheDocument();
  });

  it("flujo completo: login válido -> dashboard con el layout privado", async () => {
    abrirApp("/login");

    await userEvent.type(
      screen.getByLabelText("Correo Institucional"),
      "ana@aquachile.com"
    );

    await userEvent.type(
      screen.getByLabelText("Contraseña"),
      "AquaChile2026!"
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Ingresar al Panel" })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Panel de Evaluación Psicolaboral",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText("AquaChile · Portal Evaluadores")
    ).toBeInTheDocument();

    expect(sessionStorage.getItem("aquachile_token")).toBe("token-de-prueba");
  });

  it("las pestañas del layout filtran el dashboard", async () => {
    abrirApp("/dashboard");

    expect(
      screen.getByRole("heading", {
        name: "Listado de Todos los Candidatos",
      })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Pendientes" }));

    expect(
      await screen.findByRole("heading", {
        name: "Candidatos Pendientes",
      })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Completados" }));

    expect(
      await screen.findByRole("heading", {
        name: "Evaluaciones Completadas",
      })
    ).toBeInTheDocument();
  });

  it("desde el dashboard se llega al detalle y se puede volver", async () => {
    abrirApp("/dashboard/pendientes");

    await userEvent.click(
      await screen.findByRole("button", { name: "Evaluar" })
    );

    expect(
      await screen.findByText("Solicitud: SOL-001")
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /Volver al Dashboard/ })
    );

    expect(
      await screen.findByRole("heading", {
        name: "Panel de Evaluación Psicolaboral",
      })
    ).toBeInTheDocument();
  });

  it("Cerrar Sesión elimina la sesión y vuelve al login", async () => {
    abrirApp("/dashboard");

    await userEvent.click(
      screen.getByRole("button", { name: "Cerrar Sesión" })
    );

    expect(
      await screen.findByLabelText("Correo Institucional")
    ).toBeInTheDocument();

    expect(sessionStorage.getItem("aquachile_token")).toBeNull();
    expect(sessionStorage.getItem("aquachile_usuario")).toBeNull();
  });

  it("una URL inexistente redirige a la portada", () => {
    abrirApp("/ruta-que-no-existe");

    expect(
      screen.getByRole("heading", {
        name: "Conectamos el talento del Sur de Chile",
      })
    ).toBeInTheDocument();

    expect(window.location.pathname).toBe("/");
  });
});
