
const express = require("express");
const { validationResult } = require("express-validator");

const authController = require("../controllers/authController");
const { validarLogin } = require("../validators/authValidator");

const router = express.Router();

function comprobarValidaciones(req, res, next) {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Datos de inicio de sesión inválidos",
      errors: errores.array(),
    });
  }

  next();
}

/**
 * @swagger
 * tags:
 *   name: Autenticación
 *   description: Inicio de sesión y autenticación de usuarios internos
 */

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Iniciar sesión y obtener un token JWT
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - correo
 *               - password
 *             properties:
 *               correo:
 *                 type: string
 *                 example: evaluador@aquachile.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: MiPassword123
 *     responses:
 *       200:
 *         description: Inicio de sesión correcto. Devuelve un token JWT.
 *       400:
 *         description: Datos de inicio de sesión inválidos.
 *       401:
 *         description: Correo o contraseña incorrectos.
 *       500:
 *         description: Autenticación no configurada en el servidor.
 */
router.post(
  "/login",
  validarLogin,
  comprobarValidaciones,
  authController.login
);

module.exports = router;
