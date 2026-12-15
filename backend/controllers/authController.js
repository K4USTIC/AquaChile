
const authService = require("../services/authService");

async function login(req, res, next) {
  try {
    const { correo, password } = req.body;

    const resultado = await authService.iniciarSesion(
      correo,
      password
    );

    res.status(200).json({
      success: true,
      message: "Inicio de sesión correcto",
      data: resultado,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { login };
