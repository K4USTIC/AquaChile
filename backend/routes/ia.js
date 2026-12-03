
const express = require("express");
const iaController = require("../controllers/iaController");

const router = express.Router();

/**
 * @swagger
 * /api/ia/generar-preguntas:
 *   post:
 *     summary: Generar preguntas de entrevista mediante IA
 *     tags: [Inteligencia Artificial]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *             properties:
 *               id:
 *                 type: string
 *                 example: SOL-001
 *     responses:
 *       200:
 *         description: Preguntas generadas correctamente
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: No autorizado
 *       404:
 *         description: Solicitud no encontrada
 *       502:
 *         description: Error al comunicarse con Gemini
 */
router.post(
  "/generar-preguntas",
  iaController.generarPreguntas
);

module.exports = router;
