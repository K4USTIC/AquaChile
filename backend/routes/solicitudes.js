const express = require("express");
const { validationResult } = require("express-validator");

const solicitudesController = require("../controllers/solicitudesController");
const {
  validarCrearSolicitud,
  validarIdSolicitud,
  validarEstadoSolicitud,
} = require("../validators/solicitudesValidator");
const supabaseModule = require("../config/supabase");

const router = express.Router();

function resolverClienteSupabase(mod) {
  if (mod && typeof mod.from === "function") return mod;
  if (typeof mod === "function") return mod();
  if (mod && typeof mod === "object") {
    const clienteDirecto = Object.values(mod).find(
      (v) => v && typeof v.from === "function"
    );
    if (clienteDirecto) return clienteDirecto;
    const fabrica = Object.values(mod).find((v) => typeof v === "function");
    if (fabrica) return fabrica();
  }
  throw new Error("No se pudo inicializar el cliente desde config/supabase.js");
}

const supabase = resolverClienteSupabase(supabaseModule);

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

async function registrarNotificacionResend({
  solicitudId,
  destinatario,
  evento,
  asunto,
  html,
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    await supabase.from("notificaciones_log").insert([
      {
        solicitud_id: solicitudId,
        destinatario,
        evento,
        estado_envio: "Pendiente Config",
        detalle: "RESEND_API_KEY no configurada en el entorno",
      },
    ]);
    return { enviado: false, detalle: "RESEND_API_KEY no configurada" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from:
          process.env.RESEND_FROM_EMAIL ||
          "AquaChile Selección <onboarding@resend.dev>",
        to: [destinatario],
        subject: asunto,
        html,
      }),
    });

    const result = await response.json();
    const ok = response.ok;

    await supabase.from("notificaciones_log").insert([
      {
        solicitud_id: solicitudId,
        destinatario,
        evento,
        estado_envio: ok ? "Enviado" : "Error",
        detalle: JSON.stringify(result).slice(0, 400),
      },
    ]);

    return { enviado: ok, detalle: result };
  } catch (err) {
    await supabase.from("notificaciones_log").insert([
      {
        solicitud_id: solicitudId,
        destinatario,
        evento,
        estado_envio: "Error",
        detalle: err.message,
      },
    ]);
    return { enviado: false, detalle: err.message };
  }
}

/**
 * @swagger
 * tags:
 *   name: Solicitudes
 *   description: Gestión de solicitudes de evaluación psicolaboral, bitácora y asignación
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
 *                 example: Valentina Muñoz Paredes
 *               email:
 *                 type: string
 *                 example: vmunoz.postulante@correo-ficticio.cl
 *               familia_cargo:
 *                 type: string
 *                 example: Recursos Humanos
 *               cargo:
 *                 type: string
 *                 example: Analista de Selección
 *               cv_path:
 *                 type: string
 *                 example: Valentina_Munoz-a1b2/cv.pdf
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
 * /api/solicitudes/{id}/asignar:
 *   patch:
 *     summary: Asigna un evaluador responsable, registra en bitácora y notifica vía Resend
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Evaluador asignado y notificado
 */
router.patch("/:id/asignar", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { evaluador_asignado, correo_notificacion } = req.body || {};

    if (!evaluador_asignado || !String(evaluador_asignado).trim()) {
      return res.status(400).json({
        success: false,
        message: "Debes seleccionar un evaluador responsable.",
      });
    }

    const { data, error } = await supabase
      .from("solicitudes")
      .update({ evaluador_asignado: String(evaluador_asignado).trim() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    const autor = req.usuario?.email || "analista@aquachile.cl";

    await supabase.from("bitacora_solicitudes").insert([
      {
        solicitud_id: id,
        usuario: autor,
        accion: "Asignación de evaluador",
        detalle: `Responsable asignado: ${evaluador_asignado}`,
      },
    ]);

    const destino =
      correo_notificacion ||
      process.env.RESEND_TEST_TO ||
      "evaluador@aquachile.cl";

    const notificacion = await registrarNotificacionResend({
      solicitudId: id,
      destinatario: destino,
      evento: "Asignación de evaluación psicolaboral",
      asunto: `Nueva evaluación asignada (${id}) · AquaChile`,
      html: `
        <h3>Asignación de Evaluación Psicolaboral</h3>
        <p>Se ha asignado la solicitud <strong>${id}</strong> al profesional <strong>${evaluador_asignado}</strong>.</p>
        <p>Candidato: <strong>${data.candidato}</strong> · Cargo: <strong>${data.cargo}</strong>.</p>
      `,
    });

    res.status(200).json({
      success: true,
      data,
      notificacion,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/solicitudes/{id}/bitacora:
 *   get:
 *     summary: Obtiene el historial de bitácora y trazabilidad de una solicitud
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Registros de bitácora
 */
router.get("/:id/bitacora", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from("bitacora_solicitudes")
      .select("*")
      .eq("solicitud_id", id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.status(200).json({ success: true, data: data || [] });
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/solicitudes/{id}/bitacora:
 *   post:
 *     summary: Agrega una observación o hito de seguimiento en la bitácora
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Registro guardado en bitácora
 */
router.post("/:id/bitacora", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { accion, detalle } = req.body || {};

    if (!detalle || !String(detalle).trim()) {
      return res.status(400).json({
        success: false,
        message: "El detalle de la bitácora no puede estar vacío.",
      });
    }

    const autor = req.usuario?.email || "evaluador@aquachile.cl";

    const { data, error } = await supabase
      .from("bitacora_solicitudes")
      .insert([
        {
          solicitud_id: id,
          usuario: autor,
          accion: accion || "Seguimiento",
          detalle: String(detalle).trim(),
        },
      ])
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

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