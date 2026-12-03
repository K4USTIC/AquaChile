
const { obtenerSupabase } = require("../config/supabase");

const BUCKET_CVS = "cvs";

async function descargarCV(rutaCV) {
  if (!rutaCV || typeof rutaCV !== "string") {
    const error = new Error(
      "La solicitud no tiene un archivo CV asociado."
    );
    error.status = 404;
    throw error;
  }

  const { data, error } = await obtenerSupabase()
    .storage
    .from(BUCKET_CVS)
    .download(rutaCV);

  if (error || !data) {
    console.error(
      "Error al descargar CV:",
      error?.message || "Archivo no encontrado"
    );

    const errorDescarga = new Error(
      "No se pudo descargar el CV almacenado."
    );
    errorDescarga.status = 422;
    throw errorDescarga;
  }

  return Buffer.from(await data.arrayBuffer());
}

module.exports = {
  descargarCV,
};
