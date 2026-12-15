
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Login from "./login";
import { renderEnRuta } from "../../test/renderConRutas";
import { iniciarSesion } from "../../services/authService";

vi.mock("../../services/authService", () => ({
  iniciarSesion: vi.fn(),
}));

const abrirLogin = () =>
  renderEnRuta(<Login />, {
    path: "/login",
    url: "/login",
    marcadores: { "/dashboard": "PÁGINA DASHBOARD" },
  });

describe("Login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it("muestra el formulario de acceso", () => {
    abrirLogin();

    expect(screen.getByRole("heading", { name: "AquaChile" })).toBeInTheDocument();
    expect(screen.getByLabelText("Correo Institucional")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ingresar al Panel" })).toBeInTheDocument();
  });

  it("al enviar vacío muestra ambos errores y no entra", async () => {
    abrirLogin();

    await userEvent.click(screen.getByRole("button", { name: "Ingresar al Panel" }));

    expect(screen.getByText("El correo es obligatorio.")).toBeInTheDocument();
    expect(screen.getByText("La contraseña es obligatoria.")).toBeInTheDocument();
    expect(screen.queryByText("PÁGINA DASHBOARD")).not.toBeInTheDocument();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it("rechaza un correo que no es institucional", async () => {
    abrirLogin();

    await userEvent.type(screen.getByLabelText("Correo Institucional"), "ana@gmail.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "AquaChile2026!");

    await userEvent.click(screen.getByRole("button", { name: "Ingresar al Panel" }));

    expect(screen.getByText(/solo para correos institucionales/)).toBeInTheDocument();
    expect(screen.queryByText("PÁGINA DASHBOARD")).not.toBeInTheDocument();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it("rechaza una contraseña débil", async () => {
    abrirLogin();

    await userEvent.type(screen.getByLabelText("Correo Institucional"), "ana@aquachile.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "abc");

    await userEvent.click(screen.getByRole("button", { name: "Ingresar al Panel" }));

    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();
    expect(screen.queryByText("PÁGINA DASHBOARD")).not.toBeInTheDocument();
    expect(iniciarSesion).not.toHaveBeenCalled();
  });

  it("con datos válidos inicia sesión y navega al dashboard", async () => {
    iniciarSesion.mockImplementation(async (correo) => {
      sessionStorage.setItem("aquachile_token", "token-de-prueba");
      sessionStorage.setItem(
        "aquachile_usuario",
        JSON.stringify({ correo, rol: "evaluador" })
      );

      return { correo, rol: "evaluador" };
    });

    abrirLogin();

    await userEvent.type(screen.getByLabelText("Correo Institucional"), "ana@aquachile.com");
    await userEvent.type(screen.getByLabelText("Contraseña"), "AquaChile2026!");

    await userEvent.click(screen.getByRole("button", { name: "Ingresar al Panel" }));

    expect(iniciarSesion).toHaveBeenCalledWith("ana@aquachile.com", "AquaChile2026!");
    expect(await screen.findByText("PÁGINA DASHBOARD")).toBeInTheDocument();
    expect(sessionStorage.getItem("aquachile_token")).toBe("token-de-prueba");
  });
});
