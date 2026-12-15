const express = require("express");
const router = express.Router();
const ofertasController = require("../controllers/ofertasController");
const { verificarToken } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Ofertas
 *   description: Portal público de empleos, postulaciones con carpeta privada y gestión interna
 */

/**
 * @swagger
 * /api/ofertas:
 *   get:
 *     summary: Lista ofertas laborales publicadas (acceso público sin login)
 *     tags: [Ofertas]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *       - in: query
 *         name: familia
 *         schema:
 *           type: string
 *       - in: query
 *         name: ubicacion
 *         schema:
 *           type: string
 *       - in: query
 *         name: modalidad
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Listado de ofertas publicadas
 */
router.get("/", ofertasController.getOfertasPublicas);

/**
 * @swagger
 * /api/ofertas/admin/todas:
 *   get:
 *     summary: Lista todas las ofertas (Publicadas, Borradores y Cerradas) - Requiere JWT
 *     tags: [Ofertas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Listado completo para gestión interna
 */
router.get("/admin/todas", verificarToken, ofertasController.getOfertasInternas);

/**
 * @swagger
 * /api/ofertas/admin/postulaciones:
 *   get:
 *     summary: Lista postulaciones recibidas y sus carpetas privadas - Requiere JWT
 *     tags: [Ofertas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Listado de postulaciones
 */
router.get("/admin/postulaciones", verificarToken, ofertasController.getPostulacionesInternas);

/**
 * @swagger
 * /api/ofertas/admin/cv-url:
 *   get:
 *     summary: Genera URL firmada temporal para descargar CV privado desde Storage - Requiere JWT
 *     tags: [Ofertas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: URL firmada generada
 */
router.get("/admin/cv-url", verificarToken, ofertasController.getDescargarCVPrivado);

/**
 * @swagger
 * /api/ofertas/{id}:
 *   get:
 *     summary: Obtiene el detalle completo de una oferta laboral
 *     tags: [Ofertas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Detalle de la oferta
 */
router.get("/:id", ofertasController.getOfertaDetalle);

/**
 * @swagger
 * /api/ofertas/{id}/postular:
 *   post:
 *     summary: Envía postulación pública, crea carpeta privada en Storage y almacena CV
 *     tags: [Ofertas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       201:
 *         description: Postulación creada con carpeta privada
 */
router.post("/:id/postular", ofertasController.postPostularOferta);

/**
 * @swagger
 * /api/ofertas:
 *   post:
 *     summary: Crea una nueva oferta laboral - Requiere JWT
 *     tags: [Ofertas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Oferta creada
 */
router.post("/", verificarToken, ofertasController.postCrearOferta);

/**
 * @swagger
 * /api/ofertas/{id}:
 *   put:
 *     summary: Actualiza una oferta o cambia su estado (Publicar, Despublicar, Cerrar) - Requiere JWT
 *     tags: [Ofertas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Oferta actualizada
 */
router.put("/:id", verificarToken, ofertasController.putActualizarOferta);

module.exports = router;
