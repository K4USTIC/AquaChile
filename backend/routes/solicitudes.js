
const express = require("express");
const { validationResult } = require("express-validator");

const solicitudesController = require("../controllers/solicitudesController");
const {
  validarCrearSolicitud,
  validarIdSolicitud,
  validarEstadoSolicitud,
} = require("../validators/solicitudesValidator");

const router = express.Router();

function comprobarValidaciones(req, res, next) {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Error de validación",
      errors: errores.array(),
    });
  }

  next();
}

/**
 * @swagger
 * tags:
 *   name: Solicitudes
 *   description: Gestión de solicitudes de evaluación psicolaboral
 */

/**
 * @swagger
 * /api/solicitudes:
 *   get:
 *     summary: Listar solicitudes
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Listado de solicitudes obtenido correctamente
 *       401:
 *         description: Token no proporcionado o inválido
 */
router.get("/", solicitudesController.listar);

/**
 * @swagger
 * /api/solicitudes/{id}:
 *   get:
 *     summary: Obtener una solicitud por su código
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: SOL-001
 *     responses:
 *       200:
 *         description: Solicitud encontrada
 *       400:
 *         description: Código inválido
 *       404:
 *         description: Solicitud no encontrada
 */
router.get(
  "/:id",
  validarIdSolicitud,
  comprobarValidaciones,
  solicitudesController.obtener
);

/**
 * @swagger
 * /api/solicitudes:
 *   post:
 *     summary: Crear una solicitud
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - candidato
 *               - familia_cargo
 *               - cargo
 *             properties:
 *               candidato:
 *                 type: string
 *                 example: Juan Pérez
 *               email:
 *                 type: string
 *                 example: juan@ejemplo.cl
 *               familia_cargo:
 *                 type: string
 *                 example: Recursos Humanos
 *               cargo:
 *                 type: string
 *                 example: Analista de Selección
 *               cv_path:
 *                 type: string
 *                 example: cvs/SOL-001/cv.pdf
 *     responses:
 *       201:
 *         description: Solicitud creada correctamente
 *       400:
 *         description: Datos inválidos
 */
router.post(
  "/",
  validarCrearSolicitud,
  comprobarValidaciones,
  solicitudesController.crear
);

/**
 * @swagger
 * /api/solicitudes/{id}/estado:
 *   patch:
 *     summary: Actualizar el estado de una solicitud
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: SOL-001
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - estado
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [Pendiente, En Proceso, Completada]
 *                 example: En Proceso
 *     responses:
 *       200:
 *         description: Estado actualizado correctamente
 *       400:
 *         description: Estado inválido
 *       404:
 *         description: Solicitud no encontrada
 */
router.patch(
  "/:id/estado",
  validarEstadoSolicitud,
  comprobarValidaciones,
  solicitudesController.actualizarEstado
);

/**
 * @swagger
 * /api/solicitudes/{id}:
 *   delete:
 *     summary: Eliminar una solicitud
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         example: SOL-001
 *     responses:
 *       200:
 *         description: Solicitud eliminada correctamente
 *       404:
 *         description: Solicitud no encontrada
 */
router.delete(
  "/:id",
  validarIdSolicitud,
  comprobarValidaciones,
  solicitudesController.eliminar
);

module.exports = router;
