
import { describe, it, expect, vi, beforeEach } from "vitest";

const { fromMock, selectMock, orderMock, invokeMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  selectMock: vi.fn(),
  orderMock: vi.fn(),
  invokeMock: vi.fn(),
}));

vi.mock("../lib/supabaseClient", () => ({
  supabase: {
    from: fromMock,
    functions: {
      invoke: invokeMock,
    },
  },
}));

import {
  listarEntrevistas,
  programarEntrevista,
  mapearEntrevista,
} from "./entrevistasService";

describe("entrevistasService", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    fromMock.mockReturnValue({
      select: selectMock,
    });

    selectMock.mockReturnValue({
      order: orderMock,
    });

    orderMock.mockResolvedValue({
      data: [],
      error: null,
    });

    invokeMock.mockResolvedValue({
      data: {
        mensaje: "Entrevista programada correctamente.",
      },
      error: null,
    });
  });

  describe("mapearEntrevista", () => {
    it("convierte una entrevista al formato utilizado por React", () => {
      const fila = {
        id: "entrevista-1",
        solicitud_id: "SOL-001",
        solicitudes: {
          candidato: "Juan Pérez",
          cargo: "Analista de Selección",
        },
        fecha_inicio: "2026-12-10T14:00:00.000Z",
        fecha_fin: "2026-12-10T15:00:00.000Z",
        google_event_id: "evento-123",
        enlace_reunion: "https://meet.google.com/abc-defg-hij",
        estado: "Programada",
        created_at: "2026-12-02T12:00:00.000Z",
      };

      const resultado = mapearEntrevista(fila);

      expect(resultado).toEqual({
        id: "entrevista-1",
        solicitudId: "SOL-001",
        candidato: "Juan Pérez",
        cargo: "Analista de Selección",
        fechaInicio: "2026-12-10T14:00:00.000Z",
        fechaFin: "2026-12-10T15:00:00.000Z",
        googleEventId: "evento-123",
        enlaceReunion: "https://meet.google.com/abc-defg-hij",
        estado: "Programada",
        createdAt: "2026-12-02T12:00:00.000Z",
      });
    });

    it("acepta la relación solicitudes cuando viene como arreglo", () => {
      const fila = {
        id: "entrevista-2",
        solicitud_id: "SOL-002",
        solicitudes: [
          {
            candidato: "María López",
            cargo: "Psicóloga",
          },
        ],
      };

      const resultado = mapearEntrevista(fila);

      expect(resultado.candidato).toBe("María López");
      expect(resultado.cargo).toBe("Psicóloga");
    });

    it("utiliza valores por defecto si no existe información del candidato", () => {
      const resultado = mapearEntrevista({
        id: "entrevista-3",
        solicitud_id: "SOL-003",
        solicitudes: null,
      });

      expect(resultado.candidato).toBe("Candidato no disponible");
      expect(resultado.cargo).toBe("");
    });
  });

  describe("listarEntrevistas", () => {
    it("consulta las entrevistas ordenadas por fecha de inicio", async () => {
      const resultado = await listarEntrevistas();

      expect(fromMock).toHaveBeenCalledWith("entrevistas");
      expect(selectMock).toHaveBeenCalled();
      expect(orderMock).toHaveBeenCalledWith("fecha_inicio", {
        ascending: true,
      });
      expect(resultado).toEqual([]);
    });

    it("transforma las entrevistas recibidas desde Supabase", async () => {
      orderMock.mockResolvedValue({
        data: [
          {
            id: "entrevista-1",
            solicitud_id: "SOL-001",
            solicitudes: {
              candidato: "Juan Pérez",
              cargo: "Analista",
            },
            fecha_inicio: "2026-12-10T14:00:00.000Z",
            fecha_fin: "2026-12-10T15:00:00.000Z",
            estado: "Programada",
          },
        ],
        error: null,
      });

      const resultado = await listarEntrevistas();

      expect(resultado).toHaveLength(1);
      expect(resultado[0].candidato).toBe("Juan Pérez");
      expect(resultado[0].solicitudId).toBe("SOL-001");
    });

    it("informa cuando Supabase devuelve un error", async () => {
      orderMock.mockResolvedValue({
        data: null,
        error: {
          message: "Error de conexión",
        },
      });

      await expect(listarEntrevistas()).rejects.toThrow(
        "No se pudieron cargar las entrevistas: Error de conexión"
      );
    });

    it("informa cuando Supabase no devuelve una lista válida", async () => {
      orderMock.mockResolvedValue({
        data: null,
        error: null,
      });

      await expect(listarEntrevistas()).rejects.toThrow(
        "Supabase no devolvió una lista válida de entrevistas."
      );
    });
  });

  describe("programarEntrevista", () => {
    const datosValidos = {
      solicitudId: "SOL-001",
      fechaInicio: "2026-12-10T14:00:00.000Z",
      fechaFin: "2026-12-10T15:00:00.000Z",
    };

    it("invoca la función de Supabase con los datos de la entrevista", async () => {
      const resultado = await programarEntrevista(datosValidos);

      expect(invokeMock).toHaveBeenCalledWith(
        "programar-entrevista",
        {
          body: datosValidos,
        }
      );

      expect(resultado.mensaje).toBe(
        "Entrevista programada correctamente."
      );
    });

    it("elimina espacios del identificador de solicitud", async () => {
      await programarEntrevista({
        ...datosValidos,
        solicitudId: " SOL-001 ",
      });

      expect(invokeMock).toHaveBeenCalledWith(
        "programar-entrevista",
        {
          body: {
            ...datosValidos,
            solicitudId: "SOL-001",
          },
        }
      );
    });

    it("rechaza datos incompletos", async () => {
      await expect(
        programarEntrevista({
          solicitudId: "",
          fechaInicio: datosValidos.fechaInicio,
          fechaFin: datosValidos.fechaFin,
        })
      ).rejects.toThrow(
        "Debes indicar el candidato, la fecha y el horario."
      );

      expect(invokeMock).not.toHaveBeenCalled();
    });

    it("rechaza fechas inválidas", async () => {
      await expect(
        programarEntrevista({
          ...datosValidos,
          fechaInicio: "fecha incorrecta",
        })
      ).rejects.toThrow(
        "Las fechas de la entrevista no son válidas."
      );

      expect(invokeMock).not.toHaveBeenCalled();
    });

    it("rechaza cuando la fecha de término es anterior al inicio", async () => {
      await expect(
        programarEntrevista({
          ...datosValidos,
          fechaInicio: "2026-12-10T15:00:00.000Z",
          fechaFin: "2026-12-10T14:00:00.000Z",
        })
      ).rejects.toThrow(
        "La hora de término debe ser posterior a la hora de inicio."
      );

      expect(invokeMock).not.toHaveBeenCalled();
    });

    it("rechaza cuando la fecha de término es igual al inicio", async () => {
      await expect(
        programarEntrevista({
          ...datosValidos,
          fechaFin: datosValidos.fechaInicio,
        })
      ).rejects.toThrow(
        "La hora de término debe ser posterior a la hora de inicio."
      );

      expect(invokeMock).not.toHaveBeenCalled();
    });

    it("informa cuando falla la función de Supabase", async () => {
      invokeMock.mockResolvedValue({
        data: null,
        error: {
          message: "Error de conexión",
        },
      });

      await expect(
        programarEntrevista(datosValidos)
      ).rejects.toThrow(
        "No se pudo programar la entrevista: Error de conexión"
      );
    });

    it("informa cuando la función devuelve un error", async () => {
      invokeMock.mockResolvedValue({
        data: {
          error: "No se encontró el candidato.",
        },
        error: null,
      });

      await expect(
        programarEntrevista(datosValidos)
      ).rejects.toThrow("No se encontró el candidato.");
    });

    it("informa cuando la función no devuelve datos", async () => {
      invokeMock.mockResolvedValue({
        data: null,
        error: null,
      });

      await expect(
        programarEntrevista(datosValidos)
      ).rejects.toThrow(
        "El servicio de calendario no devolvió una respuesta válida."
      );
    });
  });
});
