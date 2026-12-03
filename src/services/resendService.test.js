
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { invokeMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
}));

vi.mock("../lib/supabaseClient", () => ({
  supabase: {
    functions: {
      invoke: invokeMock,
    },
  },
}));

import { enviarConfirmacionSolicitud } from "./resendService";

describe("resendService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("debe invocar la función de confirmación con los datos correctos", async () => {
    const datos = {
      email: "juan@gmail.com",
      nombreCandidato: "Juan Pérez",
      numeroSolicitud: "SOL-001",
    };

    invokeMock.mockResolvedValue({
      data: { mensaje: "Correo enviado correctamente." },
      error: null,
    });

    const resultado = await enviarConfirmacionSolicitud(datos);

    expect(invokeMock).toHaveBeenCalledWith("enviar-confirmacion", {
      body: datos,
    });

    expect(resultado.mensaje).toBe("Correo enviado correctamente.");
  });

  it("debe limpiar los espacios de los datos antes de enviarlos", async () => {
    invokeMock.mockResolvedValue({
      data: { mensaje: "Correo enviado correctamente." },
      error: null,
    });

    await enviarConfirmacionSolicitud({
      email: " juan@gmail.com ",
      nombreCandidato: " Juan Pérez ",
      numeroSolicitud: " SOL-001 ",
    });

    expect(invokeMock).toHaveBeenCalledWith("enviar-confirmacion", {
      body: {
        email: "juan@gmail.com",
        nombreCandidato: "Juan Pérez",
        numeroSolicitud: "SOL-001",
      },
    });
  });

  it("debe rechazar los datos obligatorios vacíos", async () => {
    await expect(
      enviarConfirmacionSolicitud({
        email: "",
        nombreCandidato: "Juan Pérez",
        numeroSolicitud: "SOL-001",
      })
    ).rejects.toThrow(
      "Faltan datos para enviar el correo de confirmación."
    );

    expect(invokeMock).not.toHaveBeenCalled();
  });

  it("debe lanzar un error si Supabase no puede invocar la función", async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: new Error("Error de conexión"),
    });

    await expect(
      enviarConfirmacionSolicitud({
        email: "juan@gmail.com",
        nombreCandidato: "Juan Pérez",
        numeroSolicitud: "SOL-001",
      })
    ).rejects.toThrow(
      "No se pudo conectar con el servicio de correo."
    );
  });

  it("debe lanzar un error si la función devuelve un error", async () => {
    invokeMock.mockResolvedValue({
      data: { error: "No se pudo enviar el correo." },
      error: null,
    });

    await expect(
      enviarConfirmacionSolicitud({
        email: "juan@gmail.com",
        nombreCandidato: "Juan Pérez",
        numeroSolicitud: "SOL-001",
      })
    ).rejects.toThrow("No se pudo enviar el correo.");
  });

  it("debe lanzar un error si la función no devuelve datos", async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(
      enviarConfirmacionSolicitud({
        email: "juan@gmail.com",
        nombreCandidato: "Juan Pérez",
        numeroSolicitud: "SOL-001",
      })
    ).rejects.toThrow(
      "El servicio de correo no devolvió una respuesta válida."
    );
  });

  it("debe controlar los errores inesperados de comunicación", async () => {
    invokeMock.mockRejectedValue(new Error("Error inesperado"));

    await expect(
      enviarConfirmacionSolicitud({
        email: "juan@gmail.com",
        nombreCandidato: "Juan Pérez",
        numeroSolicitud: "SOL-001",
      })
    ).rejects.toThrow("Error inesperado");
  });
});
