const MODALIDADES_VALIDAS = ["Presencial", "Híbrida", "Remota"];
const ESTADOS_VALIDOS = ["Publicada", "Borrador", "Cerrada"];
const MIME_PERMITIDOS = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB

function validarDatosOferta(body, esActualizacion = false) {
  const errores = [];

  if (!esActualizacion || body.titulo !== undefined) {
    if (!body.titulo || String(body.titulo).trim().length < 3) {
      errores.push("El título del cargo es obligatorio (mínimo 3 caracteres).");
    }
  }

  if (!esActualizacion || body.familia !== undefined) {
    if (!body.familia || String(body.familia).trim().length < 2) {
      errores.push("La familia o área del cargo es obligatoria.");
    }
  }

  if (!esActualizacion || body.ubicacion !== undefined) {
    if (!body.ubicacion || String(body.ubicacion).trim().length < 3) {
      errores.push("La ubicación es obligatoria.");
    }
  }

  if (body.modalidad !== undefined && !MODALIDADES_VALIDAS.includes(body.modalidad)) {
    errores.push(`Modalidad inválida. Valores permitidos: ${MODALIDADES_VALIDAS.join(", ")}.`);
  }

  if (body.vacantes !== undefined) {
    const vac = Number(body.vacantes);
    if (!Number.isInteger(vac) || vac < 1) {
      errores.push("El número de vacantes debe ser un entero mayor o igual a 1.");
    }
  }

  if (body.estado !== undefined && !ESTADOS_VALIDOS.includes(body.estado)) {
    errores.push(`Estado inválido. Valores permitidos: ${ESTADOS_VALIDOS.join(", ")}.`);
  }

  return errores;
}

function validarDatosPostulacion(body) {
  const errores = [];

  if (!body.nombre_completo || String(body.nombre_completo).trim().length < 3) {
    errores.push("El nombre completo del postulante es obligatorio.");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!body.correo || !emailRegex.test(String(body.correo).trim())) {
    errores.push("Debe ingresar un correo electrónico válido.");
  }

  if (!body.telefono || String(body.telefono).trim().length < 8) {
    errores.push("Debe ingresar un número de teléfono válido.");
  }

  if (!body.cv_base64 || !body.cv_nombre) {
    errores.push("Debe adjuntar un archivo de CV (PDF o Word).");
  } else {
    if (body.cv_tipo && !MIME_PERMITIDOS.includes(body.cv_tipo)) {
      errores.push("Formato de CV no permitido. Solo se aceptan archivos PDF o Word (.doc, .docx).");
    }
    const base64Clean = String(body.cv_base64).replace(/^data:[^;]+;base64,/, "");
    const approxBytes = Math.ceil((base64Clean.length * 3) / 4);
    if (approxBytes > MAX_CV_BYTES) {
      errores.push("El archivo CV excede el tamaño máximo permitido de 5 MB.");
    }
  }

  return errores;
}

module.exports = {
  validarDatosOferta,
  validarDatosPostulacion,
  MODALIDADES_VALIDAS,
  ESTADOS_VALIDOS,
  MIME_PERMITIDOS,
  MAX_CV_BYTES,
};
