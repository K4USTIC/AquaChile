import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import GestionOfertas from "./GestionOfertas";
import * as ofertasService from "../../services/ofertasService";

vi.mock("../../services/ofertasService");

describe("GestionOfertas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ofertasService.obtenerOfertasInternas.mockResolvedValue([
      {
        id: "OFE-001",
        titulo: "Analista de Calidad",
        ubicacion: "Calbuco, Los Lagos",
        vacantes: 2,
        total_postulaciones: 1,
        estado: "Publicada",
      },
    ]);
    ofertasService.obtenerPostulacionesInternas.mockResolvedValue([
      {
        id: "pos-1",
        nombre_completo: "Camila Rojas Soto",
        correo: "camila@ejemplo.cl",
        fecha_postulacion: "2026-12-15",
        carpeta_privada: "Camila_Rojas_Soto-8f3a",
        cv_path: "Camila_Rojas_Soto-8f3a/cv.pdf",
        ofertas: { titulo: "Analista de Calidad" },
      },
    ]);
  });

  it("muestra tabla de ofertas y postulaciones con carpetas privadas", async () => {
    render(<GestionOfertas />);
    expect(await screen.findByText("Analista de Calidad")).toBeInTheDocument();
    expect(screen.getByText("Camila Rojas Soto")).toBeInTheDocument();
    expect(screen.getByText("/Camila_Rojas_Soto-8f3a/")).toBeInTheDocument();
  });

  it("permite abrir formulario de nueva oferta y guardarla como borrador", async () => {
    const user = userEvent.setup();
    ofertasService.crearNuevaOferta.mockResolvedValue({ id: "OFE-999" });

    render(<GestionOfertas />);
    await screen.findByText("Analista de Calidad");

    await user.click(screen.getByRole("button", { name: /\+ Nueva oferta/i }));
    await user.type(
      screen.getByLabelText(/Título del cargo/i),
      "Jefe de Planta"
    );
    await user.click(
      screen.getByRole("button", { name: /Guardar como borrador/i })
    );

    await waitFor(() => {
      expect(ofertasService.crearNuevaOferta).toHaveBeenCalled();
    });
  });
});
