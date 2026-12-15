
const jwt = require("jsonwebtoken");

function verificarToken(req, res, next) {
  try {
    const autorizacion = req.headers.authorization;

    if (!autorizacion || !autorizacion.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Se requiere un token de autenticación",
      });
    }

    const token = autorizacion.split(" ")[1];

    const secreto = process.env.JWT_SECRET;

    if (!secreto) {
      return res.status(500).json({
        success: false,
        message: "La autenticación no está configurada en el servidor",
      });
    }

    const datosUsuario = jwt.verify(token, secreto);

    req.usuario = datosUsuario;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "La sesión ha expirado"
          : "Token inválido o no autorizado",
    });
  }
}

module.exports = { verificarToken };
