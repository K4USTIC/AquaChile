import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PortalOfertas from "./PortalOfertas";
import * as ofertasService from "../../services/ofertasService";

vi.mock("../../services/ofertasService");

const MOCK_OFERTAS = [
  {
    id: "OFE-001",
    titulo: "Analista de Aseguramiento de Calidad",
    familia: "Calidad",
    ubicacion: "Calbuco, Los Lagos",
    modalidad: "Presencial",
    vacantes: 2,
    remuneracion: "$1.100.000 - $1.450.000",
    fecha_publicacion: "2026-12-01",
    fecha_cierre: "2027-01-15",
    requisitos: ["Título en Ingeniería en Alimentos"],
    funciones: ["Monitorear puntos críticos"],
    beneficios: ["Seguro complementario"],
  },
];

describe("PortalOfertas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ofertasService.obtenerOfertasPublicas.mockResolvedValue(MOCK_OFERTAS);
  });

  it("renderiza ofertas publicadas y permite abrir detalle y postular con CV", async () => {
    const user = userEvent.setup();
    ofertasService.enviarPostulacionPublica.mockResolvedValue({
      success: true,
      data: { carpeta_privada: "Camila_Rojas-1a2b" },
      notificacion: { enviado: true },
    });

    render(<PortalOfertas />);

    expect(
      await screen.findByText("Analista de Aseguramiento de Calidad")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ver detalle/i }));
    expect(screen.getByText(/Requisitos/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Postular$/i }));
    expect(
      screen.getByText(/Postular a: Analista de Aseguramiento de Calidad/i)
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Nombre completo/i), "Camila Rojas");
    await user.type(
      screen.getByLabelText(/Correo electrónico/i),
      "camila@ejemplo.cl"
    );
    await user.type(screen.getByLabelText(/Teléfono/i), "+56 9 1234 5678");

    const file = new File(["contenido pdf"], "cv_camila.pdf", {
      type: "application/pdf",
    });
    await user.upload(screen.getByLabelText(/CV \(PDF o Word/i), file);

    await user.click(
      screen.getByRole("button", { name: /Enviar postulación/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/¡Postulación enviada correctamente!/i)
      ).toBeInTheDocument();
      expect(screen.getByText("Camila_Rojas-1a2b")).toBeInTheDocument();
    });
  });

  it("muestra validación si se intenta enviar sin completar datos", async () => {
    const user = userEvent.setup();
    render(<PortalOfertas />);

    await screen.findByText("Analista de Aseguramiento de Calidad");
    await user.click(screen.getByRole("button", { name: /Ver detalle/i }));
    await user.click(screen.getByRole("button", { name: /^Postular$/i }));
    await user.click(
      screen.getByRole("button", { name: /Enviar postulación/i })
    );

    expect(
      screen.getByText(/Completa todos los campos obligatorios/i)
    ).toBeInTheDocument();
  });
});
