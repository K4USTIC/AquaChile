
import { supabase } from "../lib/supabaseClient";

const FUNCION_CONFIRMACION = "enviar-confirmacion";

// Envía el correo de confirmación después de registrar una solicitud.
export async function enviarConfirmacionSolicitud({
  email,
  nombreCandidato,
  numeroSolicitud,
}) {
  if (!supabase) {
    throw new Error(
      "Supabase no está configurado. Revisa el archivo .env."
    );
  }

  if (
    !email?.trim() ||
    !nombreCandidato?.trim() ||
    !numeroSolicitud?.trim()
  ) {
    throw new Error(
      "Faltan datos para enviar el correo de confirmación."
    );
  }

  try {
    const { data, error } = await supabase.functions.invoke(
      FUNCION_CONFIRMACION,
      {
        body: {
          email: email.trim(),
          nombreCandidato: nombreCandidato.trim(),
          numeroSolicitud: numeroSolicitud.trim(),
        },
      }
    );

    if (error) {
      console.error(
        "Error al comunicarse con la función de confirmación:",
        error.message
      );

      throw new Error(
        "No se pudo conectar con el servicio de correo."
      );
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    if (!data) {
      throw new Error(
        "El servicio de correo no devolvió una respuesta válida."
      );
    }

    return data;
  } catch (error) {
    console.error("Error en enviarConfirmacionSolicitud:", error);

    if (error instanceof Error) {
      throw error;
    }

    throw new Error(
      "Ocurrió un error inesperado al enviar el correo."
    );
  }
}
