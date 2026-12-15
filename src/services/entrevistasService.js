import { supabase } from "../lib/supabaseClient";

const TABLA_ENTREVISTAS = "entrevistas";
const FUNCION_PROGRAMAR = "programar-entrevista";
const FUNCION_REPROGRAMAR = "reprogramar-entrevista";

function obtenerCliente() {
  if (!supabase) {
    throw new Error(
      "Supabase no está configurado. Revisa el archivo .env."
    );
  }

  return supabase;
}

// Convierte los datos de Supabase a un formato cómodo para React.
export function mapearEntrevista(fila) {
  const solicitud = Array.isArray(fila.solicitudes)
    ? fila.solicitudes[0]
    : fila.solicitudes;

  return {
    id: fila.id,
    solicitudId: fila.solicitud_id,
    candidato: solicitud?.candidato ?? "Candidato no disponible",
    cargo: solicitud?.cargo ?? "",
    fechaInicio: fila.fecha_inicio,
    fechaFin: fila.fecha_fin,
    googleEventId: fila.google_event_id,
    enlaceReunion: fila.enlace_reunion,
    estado: fila.estado,
    createdAt: fila.created_at,
  };
}

// Consulta todas las entrevistas registradas.
export async function listarEntrevistas() {
  const cliente = obtenerCliente();

  const { data, error } = await cliente
    .from(TABLA_ENTREVISTAS)
    .select(`
      *,
      solicitudes (
        candidato,
        cargo
      )
    `)
    .order("fecha_inicio", { ascending: true });

  if (error) {
    throw new Error(
      `No se pudieron cargar las entrevistas: ${error.message}`
    );
  }

  if (!Array.isArray(data)) {
    throw new Error(
      "Supabase no devolvió una lista válida de entrevistas."
    );
  }

  return data.map(mapearEntrevista);
}

// Solicita programar una entrevista y crear su evento en Google Calendar.
export async function programarEntrevista({
  solicitudId,
  fechaInicio,
  fechaFin,
}) {
  const cliente = obtenerCliente();

  const solicitudLimpia =
    typeof solicitudId === "string" ? solicitudId.trim() : "";

  if (!solicitudLimpia || !fechaInicio || !fechaFin) {
    throw new Error(
      "Debes indicar el candidato, la fecha y el horario."
    );
  }

  const inicio = new Date(fechaInicio);
  const fin = new Date(fechaFin);

  if (
    Number.isNaN(inicio.getTime()) ||
    Number.isNaN(fin.getTime())
  ) {
    throw new Error(
      "Las fechas de la entrevista no son válidas."
    );
  }

  if (fin <= inicio) {
    throw new Error(
      "La hora de término debe ser posterior a la hora de inicio."
    );
  }

  const { data, error } = await cliente.functions.invoke(
    FUNCION_PROGRAMAR,
    {
      body: {
        solicitudId: solicitudLimpia,
        fechaInicio: inicio.toISOString(),
        fechaFin: fin.toISOString(),
      },
    }
  );

  if (error) {
    console.error(
      "Error al comunicarse con Google Calendar:",
      error.message
    );

    throw new Error(
      `No se pudo programar la entrevista: ${error.message}`
    );
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  if (!data) {
    throw new Error(
      "El servicio de calendario no devolvió una respuesta válida."
    );
  }

  return data;
}

// Reprograma una entrevista existente manteniendo su evento y enlace Meet sin duplicar registros.
export async function reprogramarEntrevista({
  entrevistaId,
  solicitudId,
  googleEventId,
  fechaInicio,
  fechaFin,
}) {
  const cliente = obtenerCliente();

  if (!entrevistaId || !fechaInicio || !fechaFin) {
    throw new Error(
      "Debes seleccionar la entrevista y el nuevo rango horario."
    );
  }

  const inicio = new Date(fechaInicio);
  const fin = new Date(fechaFin);

  if (
    Number.isNaN(inicio.getTime()) ||
    Number.isNaN(fin.getTime())
  ) {
    throw new Error("Las nuevas fechas ingresadas no son válidas.");
  }

  if (fin <= inicio) {
    throw new Error(
      "La nueva hora de término debe ser posterior a la hora de inicio."
    );
  }

  if (inicio <= new Date()) {
    throw new Error(
      "La entrevista debe reprogramarse para una fecha y hora futura."
    );
  }

  // Si existe la Edge Function de actualización en Google Calendar, intenta sincronizar el evento
  if (googleEventId && cliente.functions?.invoke) {
    try {
      await cliente.functions.invoke(FUNCION_REPROGRAMAR, {
        body: {
          entrevistaId,
          solicitudId,
          googleEventId,
          fechaInicio: inicio.toISOString(),
          fechaFin: fin.toISOString(),
        },
      });
    } catch {
      // Continúa con la actualización consistente en Supabase
    }
  }

  const { data, error } = await cliente
    .from(TABLA_ENTREVISTAS)
    .update({
      fecha_inicio: inicio.toISOString(),
      fecha_fin: fin.toISOString(),
      estado: "Reprogramada",
    })
    .eq("id", entrevistaId)
    .select(`
      *,
      solicitudes (
        candidato,
        cargo
      )
    `)
    .single();

  if (error) {
    throw new Error(
      `No se pudo reprogramar la entrevista: ${error.message}`
    );
  }

  // Registra el cambio en la bitácora de trazabilidad de la solicitud
  if (solicitudId) {
    try {
      const usuarioGuardado = JSON.parse(
        sessionStorage.getItem("aquachile_usuario") || "{}"
      );
      await cliente.from("bitacora_solicitudes").insert([
        {
          solicitud_id: solicitudId,
          usuario: usuarioGuardado.email || "evaluador@aquachile.cl",
          accion: "Reprogramación de entrevista",
          detalle: `Nuevo horario agendado: ${inicio.toLocaleString("es-CL")} - ${fin.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}`,
        },
      ]);
    } catch {
      // No bloquea la reprogramación si la bitácora no está disponible
    }
  }

  return mapearEntrevista(data);
}