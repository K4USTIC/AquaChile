
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") ?? "";
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") ?? "";
const GOOGLE_REFRESH_TOKEN = Deno.env.get("GOOGLE_REFRESH_TOKEN") ?? "";

const ZONA_HORARIA = "America/Santiago";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const URL_SUPABASE = SUPABASE_URL.replace(/\/$/, "");

function responder(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

// Lee una respuesta JSON sin provocar un error si el servidor devuelve
// un cuerpo vacío o un formato inesperado.
async function leerJson(response: Response) {
  return await response.json().catch(() => null);
}

// Intenta eliminar el evento de Google si no se pudo guardar en Supabase.
async function eliminarEventoGoogle(
  accessToken: string,
  eventId: string,
) {
  try {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    if (!response.ok) {
      console.error(
        "No se pudo eliminar el evento de Google después del error de Supabase.",
        response.status,
      );
    }
  } catch (error) {
    console.error("Error al intentar eliminar el evento de Google:", error);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return responder({ error: "Método no permitido." }, 405);
  }

  if (
    !URL_SUPABASE ||
    !SUPABASE_SERVICE_ROLE_KEY ||
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !GOOGLE_REFRESH_TOKEN
  ) {
    return responder(
      {
        error: "Falta configurar una o más credenciales del servidor.",
      },
      500,
    );
  }

  try {
    // 1. Validar los datos recibidos.
    const body = await req.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return responder({ error: "El cuerpo de la solicitud no es válido." }, 400);
    }

    const { solicitudId, fechaInicio, fechaFin } = body;

    if (
      typeof solicitudId !== "string" ||
      !solicitudId.trim() ||
      typeof fechaInicio !== "string" ||
      !fechaInicio.trim() ||
      typeof fechaFin !== "string" ||
      !fechaFin.trim()
    ) {
      return responder(
        {
          error: "Debes indicar el candidato y las fechas de la entrevista.",
        },
        400,
      );
    }

    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);

    if (
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin <= inicio
    ) {
      return responder(
        { error: "Las fechas de la entrevista no son válidas." },
        400,
      );
    }

    const idSolicitud = solicitudId.trim();

    // 2. Buscar al candidato en Supabase.
    const solicitudResponse = await fetch(
      `${URL_SUPABASE}/rest/v1/solicitudes?id=eq.${encodeURIComponent(idSolicitud)}&select=id,candidato,cargo`,
      {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        },
      },
    );

    if (!solicitudResponse.ok) {
      console.error(
        "Error al consultar la solicitud:",
        solicitudResponse.status,
      );

      throw new Error("No se pudo consultar la solicitud en Supabase.");
    }

    const solicitudes = await leerJson(solicitudResponse);

    if (!Array.isArray(solicitudes) || solicitudes.length === 0) {
      return responder({ error: "No se encontró el candidato." }, 404);
    }

    const candidato = solicitudes[0];

    // 3. Renovar el Access Token de Google.
    const tokenResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          refresh_token: GOOGLE_REFRESH_TOKEN,
          grant_type: "refresh_token",
        }),
      },
    );

    const tokenData = await leerJson(tokenResponse);

    if (!tokenResponse.ok || !tokenData?.access_token) {
      console.error(
        "Google no pudo renovar el acceso:",
        tokenResponse.status,
      );

      throw new Error("Google no pudo renovar el acceso al calendario.");
    }

    // 4. Crear el evento en Google Calendar.
    const evento = {
      summary: `Entrevista AquaChile - ${candidato.candidato ?? "Candidato"}`,
      description:
        `Entrevista psicolaboral.\n` +
        `Candidato: ${candidato.candidato ?? "No disponible"}\n` +
        `Cargo: ${candidato.cargo ?? "No especificado"}\n` +
        `Solicitud: ${candidato.id}`,
      start: {
        dateTime: inicio.toISOString(),
        timeZone: ZONA_HORARIA,
      },
      end: {
        dateTime: fin.toISOString(),
        timeZone: ZONA_HORARIA,
      },
    };

    const googleResponse = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(evento),
      },
    );

    const googleData = await leerJson(googleResponse);

    if (!googleResponse.ok || !googleData?.id) {
      console.error(
        "Error al crear el evento en Google Calendar:",
        googleData?.error?.message ?? googleResponse.status,
      );

      throw new Error(
        googleData?.error?.message ??
          "No se pudo crear el evento en Google Calendar.",
      );
    }

    // 5. Guardar la entrevista en Supabase.
    const entrevistaResponse = await fetch(
      `${URL_SUPABASE}/rest/v1/entrevistas`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          solicitud_id: candidato.id,
          fecha_inicio: inicio.toISOString(),
          fecha_fin: fin.toISOString(),
          google_event_id: googleData.id,
          enlace_reunion: googleData.hangoutLink ?? null,
          estado: "Programada",
        }),
      },
    );

    if (!entrevistaResponse.ok) {
      await eliminarEventoGoogle(
        tokenData.access_token,
        googleData.id,
      );

      console.error(
        "Error al guardar la entrevista:",
        entrevistaResponse.status,
      );

      throw new Error(
        "El evento se creó, pero no se pudo guardar la entrevista en Supabase.",
      );
    }

    const entrevistas = await leerJson(entrevistaResponse);

    if (!Array.isArray(entrevistas) || !entrevistas[0]) {
      await eliminarEventoGoogle(
        tokenData.access_token,
        googleData.id,
      );

      throw new Error(
        "Supabase no devolvió los datos de la entrevista creada.",
      );
    }

    return responder({
      mensaje: "Entrevista programada correctamente.",
      entrevista: entrevistas[0],
      enlaceReunion: googleData.hangoutLink ?? null,
    });
  } catch (error) {
    console.error("Error al programar entrevista:", error);

    return responder(
      {
        error:
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado.",
      },
      500,
    );
  }
});
