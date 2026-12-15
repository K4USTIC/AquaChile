import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PanelJefatura from "./PanelJefatura";

describe("PanelJefatura", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.setItem("token", "fake-jwt-token");
    global.fetch = vi.fn((url) => {
      if (url.includes("/solicitudes")) {
        return Promise.resolve({
          json: () =>
            Promise.resolve([
              {
                id: "SOL-001",
                candidato: "Camila Rojas",
                familia_cargo: "Calidad",
                cargo: "Analista Calidad",
                estado: "Pendiente",
                fecha_solicitud: "2026-12-01",
              },
              {
                id: "SOL-002",
                candidato: "Diego Pérez",
                familia_cargo: "Operaciones",
                cargo: "Técnico Mantención",
                estado: "Completada",
                fecha_solicitud: "2026-12-10",
              },
            ]),
        });
      }
      return Promise.resolve({
        json: () =>
          Promise.resolve({
            data: [{ id: "OFE-001", estado: "Publicada", total_postulaciones: 4 }],
          }),
      });
    });
  });

  it("muestra indicadores reales y modo solo consulta para Jefatura", async () => {
    render(<PanelJefatura />);

    expect(
      await screen.findByText(/Modo Jefatura · Solo Consulta/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Camila Rojas")).toBeInTheDocument();
      expect(screen.getByText("Diego Pérez")).toBeInTheDocument();
    });
  });
});