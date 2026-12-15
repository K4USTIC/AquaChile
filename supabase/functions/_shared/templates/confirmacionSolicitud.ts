
// supabase/functions/_shared/templates/confirmacionSolicitud.ts

export interface DatosConfirmacionSolicitud {
  nombreCandidato: string;
  numeroSolicitud: string;
}

// Evita que los datos del candidato puedan interpretarse como código HTML.
function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Genera el contenido del correo de confirmación.
export function crearPlantillaConfirmacionSolicitud({
  nombreCandidato,
  numeroSolicitud,
}: DatosConfirmacionSolicitud) {
  const nombre = escaparHtml(nombreCandidato.trim());
  const numero = escaparHtml(numeroSolicitud.trim());

  const asunto = "Confirmación de recepción de tu solicitud - AquaChile";

  const html = `
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${asunto}</title>
      </head>

      <body style="margin: 0; padding: 0; background-color: #f3f6fa; font-family: 'Segoe UI', Arial, Helvetica, sans-serif; color: #263445;">

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f3f6fa; padding: 35px 15px;">
          <tr>
            <td align="center">

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #ffffff; border-radius: 10px; overflow: hidden;">

                <tr>
                  <td style="background-color: #1769aa; padding: 25px 35px;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 25px; font-weight: 700;">
                      AquaChile
                    </h1>
                    <p style="margin: 7px 0 0; color: #e7f2fc; font-size: 13px;">
                      Equipo de Reclutamiento
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 35px;">

                    <h2 style="margin: 0 0 22px; color: #1769aa; font-size: 24px;">
                      ¡Hemos recibido tu solicitud!
                    </h2>

                    <p style="font-size: 15px; line-height: 1.7;">
                      Hola <strong>${nombre}</strong>:
                    </p>

                    <p style="font-size: 15px; line-height: 1.7; color: #526173;">
                      Te confirmamos que tu formulario de solicitud de evaluación psicolaboral ha sido recibido correctamente.
                    </p>

                    <p style="font-size: 15px; line-height: 1.7; color: #526173;">
                      Nuestro equipo revisará tus antecedentes y se pondrá en contacto contigo si corresponde avanzar a las siguientes etapas del proceso.
                    </p>

                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 25px 0; background-color: #edf5fc; border-radius: 7px;">
                      <tr>
                        <td style="padding: 18px 22px;">
                          <p style="margin: 0 0 7px; color: #657589; font-size: 11px; font-weight: bold; letter-spacing: 1px;">
                            NÚMERO DE SOLICITUD
                          </p>
                          <p style="margin: 0; color: #1769aa; font-size: 21px; font-weight: bold;">
                            ${numero}
                          </p>
                        </td>
                      </tr>
                    </table>

                    <p style="font-size: 15px; line-height: 1.7; color: #526173;">
                      Muchas gracias por tu interés en formar parte de AquaChile.
                    </p>

                    <p style="font-size: 15px; line-height: 1.7;">
                      Saludos cordiales,<br />
                      <strong>Equipo de Reclutamiento</strong><br />
                      AquaChile
                    </p>

                  </td>
                </tr>

                <tr>
                  <td style="background-color: #f7f9fc; padding: 18px 35px; border-top: 1px solid #e7edf4;">
                    <p style="margin: 0; color: #8794a3; font-size: 11px; line-height: 1.6; text-align: center;">
                      Este es un correo automático de confirmación.<br />
                      Por favor, no respondas directamente a este mensaje.
                    </p>
                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `;

  const texto = `
Hola ${nombreCandidato},

Te confirmamos que tu formulario de solicitud de evaluación psicolaboral ha sido recibido correctamente.

Nuestro equipo revisará tus antecedentes y se pondrá en contacto contigo si corresponde avanzar a las siguientes etapas del proceso.

Número de solicitud: ${numeroSolicitud}

Muchas gracias por tu interés en formar parte de AquaChile.

Saludos cordiales,
Equipo de Reclutamiento
AquaChile

Este es un correo automático de confirmación.
  `.trim();

  return {
    asunto,
    html,
    texto,
  };
}
