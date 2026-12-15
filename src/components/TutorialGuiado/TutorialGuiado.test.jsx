import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import TutorialGuiado from "./TutorialGuiado";

describe("TutorialGuiado", () => {
  it("no renderiza nada cuando abierto es false", () => {
    const { container } = render(
      <TutorialGuiado abierto={false} onCerrar={vi.fn()} rolUsuario="Analista" />
    );
    expect(container.firstChild).toBeNull();
  });

  it("recorre los 4 pasos y permite finalizar el tutorial", async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    render(
      <TutorialGuiado abierto={true} onCerrar={onCerrar} rolUsuario="Jefatura" />
    );

    expect(screen.getByText(/Paso 1 de 4/i)).toBeInTheDocument();
    expect(screen.getByText("Jefatura")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 2 de 4/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Anterior/i }));
    expect(screen.getByText(/Paso 1 de 4/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Siguiente/i }));
    await user.click(screen.getByRole("button", { name: /Siguiente/i }));
    await user.click(screen.getByRole("button", { name: /Siguiente/i }));
    expect(screen.getByText(/Paso 4 de 4/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Finalizar/i }));
    expect(onCerrar).toHaveBeenCalledTimes(1);
  });

  it("cierra al presionar Saltar tutorial o la tecla Escape", async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    render(<TutorialGuiado abierto={true} onCerrar={onCerrar} />);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCerrar).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Saltar tutorial/i }));
    expect(onCerrar).toHaveBeenCalledTimes(2);
  });
});