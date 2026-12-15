import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import GraficoResultados, { calcularResultados } from "./GraficoResultados";

const sol = (id, resultado) => ({
  id,
  estado: resultado ? "Completada" : "Pendiente",
  evaluacion: resultado ? { resultado, informe: "x" } : null,
});

const DATOS = [
  sol("SOL-1", "Apto"),
  sol("SOL-2", "Apto"),
  sol("SOL-3", "Apto con observaciones"),
  sol("SOL-4", "No Apto"),
  sol("SOL-5", null),
  sol("SOL-6", null),
];

describe("calcularResultados", () => {
  it("calcula cantidades y porcentajes sobre las evaluaciones completadas", () => {
    const r = calcularResultados(DATOS);
    expect(r.total).toBe(6);
    expect(r.evaluadas).toBe(4);
    expect(r.sinEvaluar).toBe(2);
    expect(r.porcentajeEvaluado).toBe(67);
    const por = Object.fromEntries(r.categorias.map((c) => [c.clave, c]));
    expect(por["Apto"]).toMatchObject({ cantidad: 2, porcentaje: 50 });
    expect(por["Apto con observaciones"]).toMatchObject({ cantidad: 1, porcentaje: 25 });
    expect(por["No Apto"]).toMatchObject({ cantidad: 1, porcentaje: 25 });
  });

  it("no divide por cero cuando no hay datos", () => {
    const r = calcularResultados([]);
    expect(r.evaluadas).toBe(0);
    expect(r.porcentajeEvaluado).toBe(0);
    expect(r.categorias.every((c) => c.porcentaje === 0)).toBe(true);
  });

  it("ignora resultados desconocidos contándolos como sin evaluar", () => {
    const r = calcularResultados([{ id: "A", evaluacion: { resultado: "Otro" } }]);
    expect(r.evaluadas).toBe(0);
    expect(r.sinEvaluar).toBe(1);
  });
});

describe("GraficoResultados", () => {
  it("muestra el gráfico accesible con porcentajes y avance", () => {
    render(<GraficoResultados solicitudes={DATOS} />);
    expect(screen.getByRole("img", { name: /Apto 50%.*No apto 25%/ })).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("4 de 6 (67%)")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Avance de evaluaciones" })).toHaveAttribute("aria-valuenow", "67");
    expect(screen.getByText("2 solicitud(es) aún sin evaluar")).toBeInTheDocument();
  });

  it("usa singular cuando hay un solo evaluado", () => {
    render(<GraficoResultados solicitudes={[sol("SOL-1", "Apto")]} />);
    expect(screen.getByText("evaluado")).toBeInTheDocument();
  });

  it("muestra un aviso cuando aún no hay evaluaciones completadas", () => {
    render(<GraficoResultados solicitudes={[sol("SOL-1", null)]} />);
    expect(screen.getByText("Aún no hay evaluaciones completadas para mostrar.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
