
import { describe, it, expect, vi, beforeEach } from "vitest";

const { obtenerSupabase } = require("../config/supabase");

const {
  listarSolicitudes,
  obtenerSolicitud,
  crearSolicitud,
  actualizarEstado,
  eliminarSolicitud,
  ESTADOS_VALIDOS,
} = require("../services/solicitudesService");

describe("solicitudesService", () => {
  let consulta;
  let fromMock;

  beforeEach(() => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "clave-de-prueba";

    consulta = {
      select: vi.fn(),
      order: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn(),
      insert: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      single: vi.fn(),
    };

    consulta.select.mockReturnValue(consulta);
    consulta.eq.mockReturnValue(consulta);
    consulta.insert.mockReturnValue(consulta);
    consulta.update.mockReturnValue(consulta);
    consulta.delete.mockReturnValue(consulta);

    const cliente = obtenerSupabase();

    fromMock = vi.spyOn(cliente, "from").mockReturnValue(consulta);
  });

  it("debe listar las solicitudes ordenadas por fecha", async () => {
    const solicitudes = [{ id: "SOL-001" }];

    consulta.order.mockResolvedValue({
      data: solicitudes,
      error: null,
    });

    const resultado = await listarSolicitudes();

    expect(resultado).toEqual(solicitudes);
    expect(fromMock).toHaveBeenCalledWith("solicitudes");
    expect(consulta.order).toHaveBeenCalledWith("created_at", {
      ascending: false,
    });
  });

  it("debe informar errores al listar solicitudes", async () => {
    consulta.order.mockResolvedValue({
      data: null,
      error: { message: "Error de conexión" },
    });

    await expect(listarSolicitudes()).rejects.toThrow(
      "Error al gestionar solicitudes: Error de conexión"
    );
  });

  it("debe obtener una solicitud por su ID", async () => {
    const solicitud = { id: "SOL-001", candidato: "Juan" };

    consulta.maybeSingle.mockResolvedValue({
      data: solicitud,
      error: null,
    });

    const resultado = await obtenerSolicitud("SOL-001");

    expect(resultado).toEqual(solicitud);
    expect(consulta.eq).toHaveBeenCalledWith("id", "SOL-001");
  });

  it("debe informar cuando una solicitud no existe", async () => {
    consulta.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(obtenerSolicitud("SOL-999")).rejects.toMatchObject({
      message: "Solicitud no encontrada",
      status: 404,
    });
  });

  it("debe crear una solicitud con estado Pendiente", async () => {
    const datos = {
      candidato: "Juan Pérez",
      email: "juan@correo.com",
      familia_cargo: "Recursos Humanos",
      cargo: "Analista",
      cv_path: "cvs/juan.pdf",
    };

    const creada = { id: "SOL-002", ...datos, estado: "Pendiente" };

    consulta.single.mockResolvedValue({
      data: creada,
      error: null,
    });

    const resultado = await crearSolicitud(datos);

    expect(resultado).toEqual(creada);
    expect(consulta.insert).toHaveBeenCalledWith({
      candidato: datos.candidato,
      email: datos.email,
      familia_cargo: datos.familia_cargo,
      cargo: datos.cargo,
      cv_path: datos.cv_path,
      estado: "Pendiente",
    });
  });

  it("debe guardar valores nulos cuando email y CV no vienen informados", async () => {
    consulta.single.mockResolvedValue({
      data: { id: "SOL-003" },
      error: null,
    });

    await crearSolicitud({
      candidato: "Ana",
      familia_cargo: "Administración",
      cargo: "Asistente",
    });

    expect(consulta.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        email: null,
        cv_path: null,
        estado: "Pendiente",
      })
    );
  });

  it("debe informar errores al crear una solicitud", async () => {
    consulta.single.mockResolvedValue({
      data: null,
      error: { message: "No se pudo insertar" },
    });

    await expect(
      crearSolicitud({ candidato: "Ana" })
    ).rejects.toThrow(
      "Error al gestionar solicitudes: No se pudo insertar"
    );
  });

  it("debe actualizar a un estado válido", async () => {
    const actualizada = { id: "SOL-001", estado: "En Proceso" };

    consulta.maybeSingle.mockResolvedValue({
      data: actualizada,
      error: null,
    });

    const resultado = await actualizarEstado("SOL-001", "En Proceso");

    expect(resultado).toEqual(actualizada);
    expect(consulta.update).toHaveBeenCalledWith({
      estado: "En Proceso",
    });
  });

  it("debe rechazar un estado no válido", async () => {
    await expect(
      actualizarEstado("SOL-001", "Rechazada")
    ).rejects.toMatchObject({
      message: "Estado de solicitud no válido",
      status: 400,
    });

    expect(fromMock).not.toHaveBeenCalled();
  });

  it("debe informar cuando no existe la solicitud al actualizar", async () => {
    consulta.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(
      actualizarEstado("SOL-999", "Completada")
    ).rejects.toMatchObject({
      message: "Solicitud no encontrada",
      status: 404,
    });
  });

  it("debe eliminar una solicitud existente", async () => {
    consulta.maybeSingle.mockResolvedValue({
      data: { id: "SOL-001" },
      error: null,
    });

    const resultado = await eliminarSolicitud("SOL-001");

    expect(resultado).toEqual({ id: "SOL-001" });
    expect(consulta.delete).toHaveBeenCalled();
    expect(consulta.select).toHaveBeenCalledWith("id");
  });

  it("debe informar cuando no existe la solicitud al eliminar", async () => {
    consulta.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });

    await expect(eliminarSolicitud("SOL-999")).rejects.toMatchObject({
      message: "Solicitud no encontrada",
      status: 404,
    });
  });

  it("debe exponer los estados válidos", () => {
    expect(ESTADOS_VALIDOS).toEqual([
      "Pendiente",
      "En Proceso",
      "Completada",
    ]);
  });
});
