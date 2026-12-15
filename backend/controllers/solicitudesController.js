
const solicitudesService = require("../services/solicitudesService");

async function listar(req, res, next) {
  try {
    const solicitudes = await solicitudesService.listarSolicitudes();

    res.status(200).json({
      success: true,
      total: solicitudes.length,
      data: solicitudes,
    });
  } catch (error) {
    next(error);
  }
}

async function obtener(req, res, next) {
  try {
    const solicitud = await solicitudesService.obtenerSolicitud(
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: solicitud,
    });
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    const solicitud = await solicitudesService.crearSolicitud(req.body);

    res.status(201).json({
      success: true,
      message: "Solicitud creada correctamente",
      data: solicitud,
    });
  } catch (error) {
    next(error);
  }
}

async function actualizarEstado(req, res, next) {
  try {
    const solicitud = await solicitudesService.actualizarEstado(
      req.params.id,
      req.body.estado
    );

    res.status(200).json({
      success: true,
      message: "Estado actualizado correctamente",
      data: solicitud,
    });
  } catch (error) {
    next(error);
  }
}

async function eliminar(req, res, next) {
  try {
    const resultado = await solicitudesService.eliminarSolicitud(
      req.params.id
    );

    res.status(200).json({
      success: true,
      message: "Solicitud eliminada correctamente",
      data: resultado,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listar,
  obtener,
  crear,
  actualizarEstado,
  eliminar,
};
