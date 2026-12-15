
const iaService = require("../services/iaService");

async function generarPreguntas(req, res, next) {
  try {
    const { id } = req.body;

    if (!id || typeof id !== "string") {
      return res.status(400).json({
        success: false,
        message: "Debes proporcionar el ID de una solicitud.",
      });
    }

    const resultado =
      await iaService.generarPreguntasParaSolicitud(id);

    return res.status(200).json({
      success: true,
      message: "Preguntas generadas correctamente.",
      data: resultado,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  generarPreguntas,
};
