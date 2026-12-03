
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

async function iniciarSesion(correo, password) {
  const correoConfigurado = process.env.AUTH_EMAIL;
  const passwordHash = process.env.AUTH_PASSWORD_HASH;
  const jwtSecret = process.env.JWT_SECRET;

  if (!correoConfigurado || !passwordHash || !jwtSecret) {
    const error = new Error(
      "La autenticación no está configurada en el servidor"
    );
    error.status = 500;
    throw error;
  }

  const correoValido =
    correo.trim().toLowerCase() === correoConfigurado.trim().toLowerCase();

  const passwordValida = await bcrypt.compare(
    password,
    passwordHash
  );

  if (!correoValido || !passwordValida) {
    const error = new Error("Correo o contraseña incorrectos");
    error.status = 401;
    throw error;
  }

  const token = jwt.sign(
    {
      correo: correoConfigurado,
      rol: "evaluador",
    },
    jwtSecret,
    {
      expiresIn: "8h",
    }
  );

  return {
    token,
    usuario: {
      correo: correoConfigurado,
      rol: "evaluador",
    },
  };
}

module.exports = { iniciarSesion };
