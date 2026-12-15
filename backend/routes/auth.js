const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "aquachile_secret_key";
const CLAVE_DEMO = "Login123.";

const USUARIOS_PRUEBA = [
  {
    email: "analista@aquachile.cl",
    nombre: "Camila Soto",
    rol: "Analista",
    cargo: "Analista de Reclutamiento y Selección",
  },
  {
    email: "evaluador@aquachile.cl",
    nombre: "Matías Vera",
    rol: "Evaluador",
    cargo: "Psicólogo Evaluador Laboral",
  },
  {
    email: "jefatura@aquachile.cl",
    nombre: "Carolina Méndez",
    rol: "Jefatura",
    cargo: "Jefa de Desarrollo Organizacional",
  },
  {
    email: "evaluador@aquachile.com",
    nombre: "Matías Vera",
    rol: "Evaluador",
    cargo: "Psicólogo Evaluador Laboral",
  },
];

function esDominioCorporativoValido(correo) {
  const limpio = String(correo || "").trim().toLowerCase();
  return limpio.endsWith("@aquachile.cl") || limpio === "evaluador@aquachile.com";
}

function emitirRespuestaSesion(res, usuario, metodoAcceso) {
  const payload = {
    email: usuario.email,
    correo: usuario.email,
    nombre: usuario.nombre,
    rol: usuario.rol,
    cargo: usuario.cargo,
    metodoAcceso,
  };

  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });

  return res.status(200).json({
    success: true,
    data: {
      token,
      usuario: payload,
    },
    token,
    usuario: payload,
    user: payload,
  });
}

router.post("/login", (req, res) => {
  const correoIngresado = req.body?.correo || req.body?.email;
  const password = req.body?.password;
  const correoNormalizado = String(correoIngresado || "").trim().toLowerCase();

  if (!correoNormalizado || !password) {
    return res.status(400).json({
      success: false,
      message: "Debes ingresar correo institucional y contraseña.",
    });
  }

  if (!esDominioCorporativoValido(correoNormalizado)) {
    return res.status(400).json({
      success: false,
      message: "Acceso restringido: solo se permiten correos corporativos @aquachile.cl.",
    });
  }

  const usuario = USUARIOS_PRUEBA.find((u) => u.email === correoNormalizado);

  if (!usuario || password !== CLAVE_DEMO) {
    return res.status(401).json({
      success: false,
      message: "Credenciales corporativas incorrectas.",
    });
  }

  return emitirRespuestaSesion(res, usuario, "Credenciales Corporativas (@aquachile.cl)");
});

router.post("/entra-id", (req, res) => {
  const correoIngresado = req.body?.correo || req.body?.email;
  const correoNormalizado = String(correoIngresado || "").trim().toLowerCase();

  if (!correoNormalizado.endsWith("@aquachile.cl")) {
    return res.status(400).json({
      success: false,
      message: "La cuenta seleccionada no pertenece al tenant corporativo @aquachile.cl.",
    });
  }

  const usuario = USUARIOS_PRUEBA.find((u) => u.email === correoNormalizado);
  if (!usuario) {
    return res.status(404).json({
      success: false,
      message: "Usuario no registrado en el directorio de prueba Entra ID.",
    });
  }

  return emitirRespuestaSesion(res, usuario, "Microsoft Entra ID (SSO Simulado)");
});

module.exports = router;