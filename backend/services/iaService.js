
const solicitudesService = require("./solicitudesService");
const { descargarCV } = require("./cvStorageService");
const { extraerTextoCV } = require("./lectorCVService");
const {
  generarPreguntasEntrevista,
} = require("./geminiService");

const LIMITE_TEXTO_CV = 25000;

async function generarPreguntasParaSolicitud(id) {
  const solicitud = await solicitudesService.obtenerSolicitud(id);

  if (!solicitud.cv_path) {
    const error = new Error(
      "Esta solicitud no tiene un CV asociado."
    );
    error.status = 400;
    throw error;
  }

  const archivoCV = await descargarCV(solicitud.cv_path);

  const nombreArchivo = solicitud.cv_path
    .split("/")
    .pop();

  const textoCV = await extraerTextoCV(
    archivoCV,
    nombreArchivo
  );

  const textoLimitado = textoCV.slice(
    0,
    LIMITE_TEXTO_CV
  );

  const resultado = await generarPreguntasEntrevista({
    familiaCargo: solicitud.familia_cargo,
    cargo: solicitud.cargo,
    textoCV: textoLimitado,
  });

  return {
    solicitud: {
      id: solicitud.id,
      familiaCargo: solicitud.familia_cargo,
      cargo: solicitud.cargo,
    },
    ...resultado,
  };
}

module.exports = {
  generarPreguntasParaSolicitud,
};
