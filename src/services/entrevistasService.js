
import { supabase } from "../lib/supabaseClient";

const TABLA_ENTREVISTAS = "entrevistas";
const FUNCION_PROGRAMAR = "programar-entrevista";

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
