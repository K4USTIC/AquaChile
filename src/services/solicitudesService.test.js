
// src/services/solicitudesService.test.js
// Prueba la "capa de base de datos" con un cliente de Supabase FALSO:
// verificamos qué tabla/columnas se consultan y cómo se transforman las respuestas,
// sin internet y sin tocar tu base real.
import { describe, it, expect, vi } from "vitest";
import {
  createSolicitudesService,
  carpetaDeFila,
  construirTextoInforme,
  mapearSolicitud,
  nombreArchivoSeguro,
  nombreCarpetaPostulante,
  MENSAJE_SIN_CONFIGURAR,
} from "./solicitudesService";

// ---- Cliente falso -------------------------------------------------------
function crearConsulta(resultado) {
  const consulta = {};
  ["select", "order", "eq", "insert", "update", "upsert", "single", "maybeSingle"].forEach((metodo) => {
    consulta[metodo] = vi.fn(() => consulta);
  });
  consulta.then = (resolver, rechazar) => Promise.resolve(resultado).then(resolver, rechazar);
  return consulta;
}

function crearClienteFalso({ resultados = {}, storage = {} } = {}) {
  const consultas = {};
  const bucket = {
    upload: vi.fn(async () => storage.upload ?? { data: {}, error: null }),
    createSignedUrl: vi.fn(async () => storage.createSignedUrl ?? { data: { signedUrl: "https://ejemplo.test/firmada" }, error: null }),
    remove: vi.fn(async () => storage.remove ?? { data: [], error: null }),
  };
  const cliente = {
    from: vi.fn((tabla) => {
      consultas[tabla] = crearConsulta(resultados[tabla] ?? { data: null, error: null });
      return consultas[tabla];
    }),
    storage: { from: vi.fn(() => bucket) },
  };
  return { cliente, consultas, bucket };
}

const FILA_DB = {
  id: "SOL-001",
  candidato: "Juan Pérez",
  email: "juan@gmail.com",
  familia_cargo: "Recursos Humanos",
  cargo: "Analista de Selección",
  fecha_solicitud: "2026-10-05",
  estado: "Pendiente",
  cv_path: "123-abc-cv.pdf",
};

// ---- Funciones puras -----------------------------------------------------
describe("mapearSolicitud", () => {
  it("convierte las columnas de la base (snake_case) al formato de la app (camelCase)", () => {
    expect(mapearSolicitud(FILA_DB)).toEqual({
      id: "SOL-001",
      candidato: "Juan Pérez",
      email: "juan@gmail.com",
      familiaCargo: "Recursos Humanos",
      cargo: "Analista de Selección",
      fechaSolicitud: "2026-10-05",
      estado: "Pendiente",
      cvPath: "123-abc-cv.pdf",
      carpetaPath: null,
      evaluacion: null,
    });
  });

  it("deduce la carpeta desde la ruta del CV o usa carpeta_path si existe", () => {
    expect(carpetaDeFila({ cv_path: "Juan_Perez-ab12/cv.pdf" })).toBe("Juan_Perez-ab12");
    expect(carpetaDeFila({ cv_path: "x/y.pdf", carpeta_path: "Otra-1" })).toBe("Otra-1");
    expect(carpetaDeFila({ cv_path: null })).toBeNull();
    expect(mapearSolicitud({ ...FILA_DB, carpeta_path: "Juan_Perez-ab12" }).carpetaPath).toBe("Juan_Perez-ab12");
  });

  it("construye el texto del informe con los datos de la solicitud", () => {
    const texto = construirTextoInforme({
      id: "SOL-001", candidato: "Juan Pérez", cargo: "Analista", resultado: "Apto", informe: "Buen perfil", fecha: "2026-12-14",
    });
    expect(texto).toContain("Solicitud: SOL-001");
    expect(texto).toContain("Resultado: Apto");
    expect(texto).toContain("Buen perfil");
  });

  it("si no hay correo deja email en null", () => {
    expect(mapearSolicitud({ ...FILA_DB, email: null }).email).toBeNull();
  });

  it("si no hay CV deja cvPath en null", () => {
    expect(mapearSolicitud({ ...FILA_DB, cv_path: null }).cvPath).toBeNull();
  });

  it("incluye la evaluación cuando viene como objeto", () => {
    const fila = { ...FILA_DB, evaluaciones: { resultado: "Apto", informe: "Muy bien" } };
    expect(mapearSolicitud(fila).evaluacion).toEqual({ resultado: "Apto", informe: "Muy bien" });
  });

  it("incluye la evaluación cuando viene dentro de un arreglo", () => {
    const fila = { ...FILA_DB, evaluaciones: [{ resultado: "No Apto", informe: "Revisar" }] };
    expect(mapearSolicitud(fila).evaluacion).toEqual({ resultado: "No Apto", informe: "Revisar" });
  });

  it("un arreglo vacío de evaluaciones significa que aún no hay evaluación", () => {
    expect(mapearSolicitud({ ...FILA_DB, evaluaciones: [] }).evaluacion).toBeNull();
  });
});

describe("nombreArchivoSeguro", () => {
  it("quita tildes y reemplaza espacios y símbolos por guion bajo", () => {
    expect(nombreArchivoSeguro("Currículum Juan Pérez.pdf")).toBe("Curriculum_Juan_Perez.pdf");
    expect(nombreArchivoSeguro("cv (final)#2.docx")).toBe("cv__final__2.docx");
  });
});

// ---- Servicio ------------------------------------------------------------
describe("solicitudesService sin configurar", () => {
  it("si no hay cliente de Supabase avisa con un mensaje claro", async () => {
    const servicio = createSolicitudesService(null);
    await expect(servicio.listarSolicitudes()).rejects.toThrow(MENSAJE_SIN_CONFIGURAR);
    await expect(servicio.obtenerSolicitud("SOL-001")).rejects.toThrow(MENSAJE_SIN_CONFIGURAR);
  });
});

describe("listarSolicitudes", () => {
  it("consulta la tabla solicitudes, de la más nueva a la más antigua, y entrega el formato de la app", async () => {
    const { cliente, consultas } = crearClienteFalso({ resultados: { solicitudes: { data: [FILA_DB], error: null } } });
    const lista = await createSolicitudesService(cliente).listarSolicitudes();

    expect(cliente.from).toHaveBeenCalledWith("solicitudes");
    expect(consultas.solicitudes.select).toHaveBeenCalledWith("*");
    expect(consultas.solicitudes.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(lista).toHaveLength(1);
    expect(lista[0].familiaCargo).toBe("Recursos Humanos");
    expect(lista[0].email).toBe("juan@gmail.com");
  });

  it("devuelve un arreglo vacío si no hay solicitudes", async () => {
    const { cliente } = crearClienteFalso({ resultados: { solicitudes: { data: [], error: null } } });
    expect(await createSolicitudesService(cliente).listarSolicitudes()).toEqual([]);
  });

  it("si Supabase responde con error, lo informa", async () => {
    const { cliente } = crearClienteFalso({ resultados: { solicitudes: { data: null, error: { message: "sin permiso" } } } });
    await expect(createSolicitudesService(cliente).listarSolicitudes()).rejects.toThrow(
      "No se pudieron cargar las solicitudes: sin permiso"
    );
  });
});

describe("obtenerSolicitud", () => {
  it("busca por ID e incluye la evaluación asociada", async () => {
    const { cliente, consultas } = crearClienteFalso({ resultados: { solicitudes: { data: FILA_DB, error: null } } });
    const solicitud = await createSolicitudesService(cliente).obtenerSolicitud("SOL-001");

    expect(consultas.solicitudes.select).toHaveBeenCalledWith("*, evaluaciones(resultado, informe)");
    expect(consultas.solicitudes.eq).toHaveBeenCalledWith("id", "SOL-001");
    expect(solicitud.id).toBe("SOL-001");
    expect(solicitud.email).toBe("juan@gmail.com");
  });

  it("devuelve null si el ID no existe", async () => {
    const { cliente } = crearClienteFalso({ resultados: { solicitudes: { data: null, error: null } } });
    expect(await createSolicitudesService(cliente).obtenerSolicitud("SOL-999")).toBeNull();
  });

  it("si Supabase responde con error, lo informa", async () => {
    const { cliente } = crearClienteFalso({ resultados: { solicitudes: { data: null, error: { message: "caído" } } } });
    await expect(createSolicitudesService(cliente).obtenerSolicitud("SOL-001")).rejects.toThrow(
      "No se pudo cargar la solicitud: caído"
    );
  });
});

describe("crearSolicitud", () => {
  const cv = new File(["cv"], "Currículum Juan.pdf", { type: "application/pdf" });
  const datos = {
    nombreCandidato: "  Juan Pérez ",
    email: "  juan@gmail.com ",
    familiaCargo: "Recursos Humanos",
    nombreCargo: "Analista de Selección",
    cv,
  };

  it("sube el CV al bucket «cvs» y guarda la solicitud con la ruta del archivo y el correo", async () => {
    const { cliente, consultas, bucket } = crearClienteFalso({
      resultados: { solicitudes: { data: { ...FILA_DB, id: "SOL-004" }, error: null } },
    });
    const creada = await createSolicitudesService(cliente).crearSolicitud(datos);

    expect(cliente.storage.from).toHaveBeenCalledWith("cvs");
    const [ruta, archivo, opciones] = bucket.upload.mock.calls[0];
    // Carpeta propia del postulante (nombre + código único) con el CV dentro
    expect(ruta).toMatch(/^Juan_Perez-[a-z0-9]+\/Curriculum_Juan\.pdf$/);
    expect(archivo).toBe(cv);
    expect(opciones).toEqual({ contentType: "application/pdf", upsert: false });

    expect(consultas.solicitudes.insert).toHaveBeenCalledWith({
      candidato: "Juan Pérez",
      email: "juan@gmail.com",
      familia_cargo: "Recursos Humanos",
      cargo: "Analista de Selección",
      cv_path: ruta,
      carpeta_path: ruta.split("/")[0],
    });
    expect(creada.id).toBe("SOL-004");
    expect(creada.email).toBe("juan@gmail.com");
  });

  it("si falla la subida del CV no guarda la solicitud", async () => {
    const { cliente } = crearClienteFalso({ storage: { upload: { data: null, error: { message: "archivo muy grande" } } } });
    await expect(createSolicitudesService(cliente).crearSolicitud(datos)).rejects.toThrow(
      "No se pudo subir el CV: archivo muy grande"
    );
    expect(cliente.from).not.toHaveBeenCalled();
  });

  it("si falla el guardado, borra el CV que ya se había subido", async () => {
    const { cliente, bucket } = crearClienteFalso({
      resultados: { solicitudes: { data: null, error: { message: "violación de política" } } },
    });
    await expect(createSolicitudesService(cliente).crearSolicitud(datos)).rejects.toThrow(
      "No se pudo guardar la solicitud: violación de política"
    );
    const rutaSubida = bucket.upload.mock.calls[0][0];
    expect(bucket.remove).toHaveBeenCalledWith([rutaSubida]);
  });
});

describe("guardarEvaluacion", () => {
  const FILA_CARPETA = { id: "SOL-001", candidato: "Juan Pérez", cargo: "Analista", cv_path: "Juan_Perez-ab12/cv.pdf", carpeta_path: null };

  it("guarda el informe, lo archiva en la carpeta del postulante y marca la solicitud como Completada", async () => {
    const { cliente, consultas, bucket } = crearClienteFalso({ resultados: { solicitudes: { data: FILA_CARPETA, error: null } } });
    await createSolicitudesService(cliente).guardarEvaluacion("SOL-001", { resultado: "Apto", informe: "Excelente" });

    expect(consultas.evaluaciones.upsert).toHaveBeenCalledWith(
      { solicitud_id: "SOL-001", resultado: "Apto", informe: "Excelente" },
      { onConflict: "solicitud_id" }
    );
    const [ruta, , opciones] = bucket.upload.mock.calls[0];
    expect(ruta).toBe("Juan_Perez-ab12/informe_psicolaboral.txt");
    expect(opciones).toEqual({ contentType: "text/plain", upsert: true });
    expect(consultas.solicitudes.update).toHaveBeenCalledWith({ estado: "Completada" });
    expect(consultas.solicitudes.eq).toHaveBeenCalledWith("id", "SOL-001");
  });

  it("si la solicitud no tenía carpeta, crea una y guarda su ruta", async () => {
    const { cliente, consultas, bucket } = crearClienteFalso({
      resultados: { solicitudes: { data: { ...FILA_CARPETA, cv_path: null }, error: null } },
    });
    await createSolicitudesService(cliente).guardarEvaluacion("SOL-001", { resultado: "Apto", informe: "ok" });

    const ruta = bucket.upload.mock.calls[0][0];
    expect(ruta).toMatch(/^Juan_Perez-[a-z0-9]+\/informe_psicolaboral\.txt$/);
    expect(consultas.solicitudes.update).toHaveBeenCalledWith({ estado: "Completada", carpeta_path: ruta.split("/")[0] });
  });

  it("si falla al guardar el informe, no cambia el estado de la solicitud", async () => {
    const { cliente } = crearClienteFalso({ resultados: { evaluaciones: { data: null, error: { message: "rechazado" } } } });
    await expect(
      createSolicitudesService(cliente).guardarEvaluacion("SOL-001", { resultado: "Apto", informe: "x" })
    ).rejects.toThrow("No se pudo guardar la evaluación: rechazado");
    expect(cliente.from).not.toHaveBeenCalledWith("solicitudes");
  });

  it("si no encuentra la solicitud, informa que no pudo ubicar la carpeta", async () => {
    const { cliente } = crearClienteFalso();
    await expect(
      createSolicitudesService(cliente).guardarEvaluacion("SOL-001", { resultado: "Apto", informe: "x" })
    ).rejects.toThrow("No se pudo ubicar la carpeta del postulante");
  });

  it("si falla la subida del informe a la carpeta, no marca la solicitud como Completada", async () => {
    const { cliente, consultas } = crearClienteFalso({
      resultados: { solicitudes: { data: FILA_CARPETA, error: null } },
      storage: { upload: { data: null, error: { message: "sin espacio" } } },
    });
    await expect(
      createSolicitudesService(cliente).guardarEvaluacion("SOL-001", { resultado: "Apto", informe: "x" })
    ).rejects.toThrow("No se pudo guardar el informe en la carpeta: sin espacio");
    expect(consultas.solicitudes.update).not.toHaveBeenCalled();
  });

  it("si falla el cambio de estado, lo informa", async () => {
    const { cliente, consultas } = crearClienteFalso({ resultados: { solicitudes: { data: FILA_CARPETA, error: null } } });
    const servicio = createSolicitudesService(cliente);
    cliente.from.mockImplementation((tabla) => {
      const c = crearConsulta(tabla === "solicitudes" ? { data: FILA_CARPETA, error: null } : { data: null, error: null });
      if (tabla === "solicitudes") {
        c.update = vi.fn(() => { const u = crearConsulta({ data: null, error: { message: "bloqueado" } }); return u; });
      }
      consultas[tabla] = c;
      return c;
    });
    await expect(servicio.guardarEvaluacion("SOL-001", { resultado: "Apto", informe: "x" })).rejects.toThrow(
      "No se pudo actualizar el estado: bloqueado"
    );
  });
});

describe("subirTranscripcion", () => {
  const FILA_CARPETA = { id: "SOL-001", candidato: "Juan Pérez", cv_path: "Juan_Perez-ab12/cv.pdf", carpeta_path: null };
  const txt = new File(["entrevista"], "notas.txt", { type: "text/plain" });

  it("exige autorización para usar la transcripción", async () => {
    const { cliente } = crearClienteFalso();
    await expect(createSolicitudesService(cliente).subirTranscripcion("SOL-001", txt, { autorizado: false })).rejects.toThrow(
      "autorización"
    );
    await expect(createSolicitudesService(cliente).subirTranscripcion("SOL-001", txt)).rejects.toThrow("autorización");
  });

  it("solo acepta .txt o PDF", async () => {
    const { cliente } = crearClienteFalso();
    const exe = new File(["x"], "virus.exe", { type: "application/x-msdownload" });
    await expect(createSolicitudesService(cliente).subirTranscripcion("SOL-001", exe, { autorizado: true })).rejects.toThrow(
      "texto (.txt) o PDF"
    );
    await expect(createSolicitudesService(cliente).subirTranscripcion("SOL-001", null, { autorizado: true })).rejects.toThrow(
      "texto (.txt) o PDF"
    );
  });

  it("rechaza archivos de más de 5 MB", async () => {
    const { cliente } = crearClienteFalso();
    const grande = new File(["x"], "grande.txt", { type: "text/plain" });
    Object.defineProperty(grande, "size", { value: 6 * 1024 * 1024 });
    await expect(createSolicitudesService(cliente).subirTranscripcion("SOL-001", grande, { autorizado: true })).rejects.toThrow(
      "5 MB"
    );
  });

  it("la guarda en la misma carpeta del postulante", async () => {
    const { cliente, bucket } = crearClienteFalso({ resultados: { solicitudes: { data: FILA_CARPETA, error: null } } });
    const ruta = await createSolicitudesService(cliente).subirTranscripcion("SOL-001", txt, { autorizado: true });

    expect(ruta).toBe("Juan_Perez-ab12/transcripcion_entrevista.txt");
    expect(bucket.upload).toHaveBeenCalledWith(ruta, txt, { contentType: "text/plain", upsert: true });
  });

  it("usa la extensión pdf cuando el archivo es PDF", async () => {
    const { cliente } = crearClienteFalso({ resultados: { solicitudes: { data: FILA_CARPETA, error: null } } });
    const pdf = new File(["x"], "t.pdf", { type: "application/pdf" });
    expect(await createSolicitudesService(cliente).subirTranscripcion("SOL-001", pdf, { autorizado: true })).toBe(
      "Juan_Perez-ab12/transcripcion_entrevista.pdf"
    );
  });

  it("informa si la solicitud no existe o no tiene carpeta", async () => {
    const sinSolicitud = crearClienteFalso();
    await expect(createSolicitudesService(sinSolicitud.cliente).subirTranscripcion("SOL-9", txt, { autorizado: true })).rejects.toThrow(
      "No se pudo ubicar la carpeta"
    );
    const sinCarpeta = crearClienteFalso({ resultados: { solicitudes: { data: { ...FILA_CARPETA, cv_path: null }, error: null } } });
    await expect(createSolicitudesService(sinCarpeta.cliente).subirTranscripcion("SOL-001", txt, { autorizado: true })).rejects.toThrow(
      "aún no tiene carpeta"
    );
  });

  it("si Storage falla, lo informa", async () => {
    const { cliente } = crearClienteFalso({
      resultados: { solicitudes: { data: FILA_CARPETA, error: null } },
      storage: { upload: { data: null, error: { message: "caído" } } },
    });
    await expect(createSolicitudesService(cliente).subirTranscripcion("SOL-001", txt, { autorizado: true })).rejects.toThrow(
      "No se pudo subir la transcripción: caído"
    );
  });
});

describe("obtenerUrlCV", () => {
  it("pide una URL temporal de 60 segundos", async () => {
    const { cliente, bucket } = crearClienteFalso();
    const url = await createSolicitudesService(cliente).obtenerUrlCV("123-abc-cv.pdf");

    expect(bucket.createSignedUrl).toHaveBeenCalledWith("123-abc-cv.pdf", 60);
    expect(url).toBe("https://ejemplo.test/firmada");
  });

  it("si no se puede firmar la URL, lo informa", async () => {
    const { cliente } = crearClienteFalso({ storage: { createSignedUrl: { data: null, error: { message: "no existe" } } } });
    await expect(createSolicitudesService(cliente).obtenerUrlCV("x.pdf")).rejects.toThrow("No se pudo obtener el CV: no existe");
  });
});

describe("nombreCarpetaPostulante", () => {
  it("usa el nombre sin tildes ni espacios y agrega un código", () => {
    expect(nombreCarpetaPostulante("  María   José Núñez ")).toMatch(/^Maria_Jose_Nunez-[a-z0-9]+$/);
  });

  it("genera códigos distintos para personas con el mismo nombre", () => {
    expect(nombreCarpetaPostulante("Juan Pérez")).not.toBe(nombreCarpetaPostulante("Juan Pérez"));
  });

  it("si el nombre queda vacío usa «postulante»", () => {
    expect(nombreCarpetaPostulante("   ")).toMatch(/^postulante-/);
  });
});
