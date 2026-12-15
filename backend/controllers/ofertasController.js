const ofertasService = require("../services/ofertasService");
const {
  validarDatosOferta,
  validarDatosPostulacion,
} = require("../validators/ofertasValidator");

async function getOfertasPublicas(req, res, next) {
  try {
    const { q, familia, ubicacion, modalidad } = req.query;
    const ofertas = await ofertasService.listarOfertas({
      soloPublicadas: true,
      q,
      familia,
      ubicacion,
      modalidad,
    });
    res.status(200).json({ success: true, data: ofertas });
  } catch (error) {
    next(error);
  }
}

async function getOfertasInternas(req, res, next) {
  try {
    const ofertas = await ofertasService.listarOfertas({ soloPublicadas: false });
    res.status(200).json({ success: true, data: ofertas });
  } catch (error) {
    next(error);
  }
}

async function getOfertaDetalle(req, res, next) {
  try {
    const oferta = await ofertasService.obtenerOfertaPorId(req.params.id);
    res.status(200).json({ success: true, data: oferta });
  } catch (error) {
    next(error);
  }
}

async function postCrearOferta(req, res, next) {
  try {
    const errores = validarDatosOferta(req.body, false);
    if (errores.length > 0) {
      return res.status(400).json({ success: false, message: errores.join(" "), errores });
    }
    const oferta = await ofertasService.crearOferta(req.body);
    res.status(201).json({ success: true, data: oferta });
  } catch (error) {
    next(error);
  }
}

async function putActualizarOferta(req, res, next) {
  try {
    const errores = validarDatosOferta(req.body, true);
    if (errores.length > 0) {
      return res.status(400).json({ success: false, message: errores.join(" "), errores });
    }
    const oferta = await ofertasService.actualizarOferta(req.params.id, req.body);
    res.status(200).json({ success: true, data: oferta });
  } catch (error) {
    next(error);
  }
}

async function postPostularOferta(req, res, next) {
  try {
    const errores = validarDatosPostulacion(req.body);
    if (errores.length > 0) {
      return res.status(400).json({ success: false, message: errores.join(" "), errores });
    }
    const resultado = await ofertasService.registrarPostulacion(req.params.id, req.body);
    res.status(201).json({
      success: true,
      message: "Postulación registrada y carpeta privada creada exitosamente.",
      data: resultado.postulacion,
      notificacion: resultado.notificacion,
    });
  } catch (error) {
    next(error);
  }
}

async function getPostulacionesInternas(req, res, next) {
  try {
    const postulaciones = await ofertasService.listarPostulacionesRecientes();
    res.status(200).json({ success: true, data: postulaciones });
  } catch (error) {
    next(error);
  }
}

async function getDescargarCVPrivado(req, res, next) {
  try {
    const { path } = req.query;
    if (!path) {
      return res.status(400).json({ success: false, message: "Ruta de archivo requerida." });
    }
    const signedUrl = await ofertasService.obtenerUrlDescargaCV(path);
    res.status(200).json({ success: true, signedUrl });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getOfertasPublicas,
  getOfertasInternas,
  getOfertaDetalle,
  postCrearOferta,
  putActualizarOferta,
  postPostularOferta,
  getPostulacionesInternas,
  getDescargarCVPrivado,
};
