
import { crearPlantillaConfirmacionSolicitud } from "../_shared/templates/confirmacionSolicitud.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function responder(datos: unknown, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return responder({ error: "Método no permitido." }, 405);
  }

  try {
    const datos = await req.json().catch(() => null);

    if (
      !datos ||
      typeof datos !== "object" ||
      Array.isArray(datos)
    ) {
      return responder(
        { error: "Los datos enviados no son válidos." },
        400,
      );
    }

    const { email, nombreCandidato, numeroSolicitud } = datos;

    if (
      typeof email !== "string" ||
      typeof nombreCandidato !== "string" ||
      typeof numeroSolicitud !== "string"
    ) {
      return responder(
        { error: "Faltan datos para enviar la confirmación." },
        400,
      );
    }

    const correoLimpio = email.trim();
    const nombreLimpio = nombreCandidato.trim();
    const numeroLimpio = numeroSolicitud.trim();

    const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !formatoCorreo.test(correoLimpio) ||
      correoLimpio.length > 254
    ) {
      return responder(
        { error: "El correo electrónico no es válido." },
        400,
      );
    }

    if (
      !nombreLimpio ||
      !numeroLimpio ||
      nombreLimpio.length > 150 ||
      numeroLimpio.length > 50
    ) {
      return responder(
        { error: "Los datos enviados no son válidos." },
        400,
      );
    }

    const apiKey = Deno.env.get("RESEND_API_KEY")?.trim();

    if (!apiKey) {
      console.error("No está configurado RESEND_API_KEY.");

      return responder(
        { error: "El servicio de correo no está configurado." },
        500,
      );
    }

    const plantilla = crearPlantillaConfirmacionSolicitud({
      nombreCandidato: nombreLimpio,
      numeroSolicitud: numeroLimpio,
    });

    const remitente =
      Deno.env.get("RESEND_FROM_EMAIL")?.trim() ||
      "AquaChile <onboarding@resend.dev>";

    const respuestaResend = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: remitente,
          to: [correoLimpio],
          subject: plantilla.asunto,
          html: plantilla.html,
          text: plantilla.texto,
        }),
      },
    );

    const resultado = await respuestaResend
      .json()
      .catch(() => null);

    if (!respuestaResend.ok) {
      console.error(
        "Resend rechazó el envío. Código:",
        respuestaResend.status,
        "Detalle:",
        resultado,
      );

      return responder(
        { error: "No se pudo enviar el correo de confirmación." },
        502,
      );
    }

    if (!resultado?.id) {
      console.error(
        "Resend respondió sin devolver un identificador de correo."
      );

      return responder(
        { error: "Resend no confirmó el envío del correo." },
        502,
      );
    }

    return responder({
      mensaje: "Correo de confirmación enviado correctamente.",
      id: resultado.id,
    });
  } catch (error) {
    console.error("Error al enviar la confirmación:", error);

    return responder(
      { error: "Ocurrió un error al enviar el correo." },
      500,
    );
  }
});
