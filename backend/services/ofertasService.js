const crypto = require("crypto");
const supabaseModule = require("../config/supabase");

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

function normalizarLista(valor) {
  if (Array.isArray(valor)) {
    return valor.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof valor === "string") {
    return valor
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function generarNombreCarpetaPrivada(nombreCompleto) {
  const limpio = String(nombreCompleto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const sufijo = crypto.randomBytes(2).toString("hex");
  return `${limpio || "Postulante"}-${sufijo}`;
}

async function listarOfertas({ soloPublicadas = false, q = "", familia = "", ubicacion = "", modalidad = "" } = {}) {
  let query = supabase
    .from("ofertas")
    .select("*")
    .order("created_at", { ascending: false });

  if (soloPublicadas) {
    query = query.eq("estado", "Publicada");
  }
  if (familia) {
    query = query.eq("familia", familia);
  }
  if (ubicacion) {
    query = query.eq("ubicacion", ubicacion);
  }
  if (modalidad) {
    query = query.eq("modalidad", modalidad);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let ofertas = data || [];

  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    ofertas = ofertas.filter(
      (o) =>
        (o.titulo && o.titulo.toLowerCase().includes(term)) ||
        (o.familia && o.familia.toLowerCase().includes(term)) ||
        (o.ubicacion && o.ubicacion.toLowerCase().includes(term))
    );
  }

  // Adjuntar conteo de postulaciones por oferta
  const { data: postulacionesData } = await supabase
    .from("postulaciones")
    .select("oferta_id");

  const conteoPorOferta = {};
  (postulacionesData || []).forEach((p) => {
    conteoPorOferta[p.oferta_id] = (conteoPorOferta[p.oferta_id] || 0) + 1;
  });

  return ofertas.map((o) => ({
    ...o,
    total_postulaciones: conteoPorOferta[o.id] || 0,
  }));
}

async function obtenerOfertaPorId(id) {
  const { data, error } = await supabase
    .from("ofertas")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    const err = new Error("Oferta laboral no encontrada");
    err.status = 404;
    throw err;
  }
  return data;
}

async function crearOferta(payload) {
  const id = `OFE-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const nuevaOferta = {
    id,
    titulo: String(payload.titulo).trim(),
    familia: String(payload.familia).trim(),
    ubicacion: String(payload.ubicacion).trim(),
    modalidad: payload.modalidad || "Presencial",
    vacantes: Number(payload.vacantes) || 1,
    remuneracion: payload.remuneracion ? String(payload.remuneracion).trim() : "A convenir",
    descripcion: payload.descripcion ? String(payload.descripcion).trim() : "",
    requisitos: normalizarLista(payload.requisitos),
    funciones: normalizarLista(payload.funciones),
    beneficios: normalizarLista(payload.beneficios),
    estado: payload.estado || "Borrador",
    fecha_publicacion: payload.fecha_publicacion || new Date().toISOString().slice(0, 10),
    fecha_cierre:
      payload.fecha_cierre ||
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };

  const { data, error } = await supabase
    .from("ofertas")
    .insert([nuevaOferta])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function actualizarOferta(id, payload) {
  const cambios = {};
  if (payload.titulo !== undefined) cambios.titulo = String(payload.titulo).trim();
  if (payload.familia !== undefined) cambios.familia = String(payload.familia).trim();
  if (payload.ubicacion !== undefined) cambios.ubicacion = String(payload.ubicacion).trim();
  if (payload.modalidad !== undefined) cambios.modalidad = payload.modalidad;
  if (payload.vacantes !== undefined) cambios.vacantes = Number(payload.vacantes);
  if (payload.remuneracion !== undefined) cambios.remuneracion = String(payload.remuneracion).trim();
  if (payload.descripcion !== undefined) cambios.descripcion = String(payload.descripcion).trim();
  if (payload.requisitos !== undefined) cambios.requisitos = normalizarLista(payload.requisitos);
  if (payload.funciones !== undefined) cambios.funciones = normalizarLista(payload.funciones);
  if (payload.beneficios !== undefined) cambios.beneficios = normalizarLista(payload.beneficios);
  if (payload.estado !== undefined) cambios.estado = payload.estado;
  if (payload.fecha_cierre !== undefined) cambios.fecha_cierre = payload.fecha_cierre;

  const { data, error } = await supabase
    .from("ofertas")
    .update(cambios)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

async function enviarNotificacionResend(postulacion, oferta) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { enviado: false, detalle: "RESEND_API_KEY no configurada en entorno" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "AquaChile Selección <onboarding@resend.dev>",
        to: [postulacion.correo],
        subject: `Confirmación de postulación: ${oferta.titulo} - AquaChile`,
        html: `
          <h2>¡Postulación recibida en AquaChile!</h2>
          <p>Hola <strong>${postulacion.nombre_completo}</strong>,</p>
          <p>Hemos recibido correctamente tus antecedentes para el cargo <strong>${oferta.titulo}</strong> (${oferta.ubicacion}).</p>
          <p>Código de carpeta privada asignada: <code>${postulacion.carpeta_privada}</code></p>
          <p>Nuestro equipo de Reclutamiento y Selección revisará tu perfil y te contactará ante avances del proceso.</p>
          <hr />
          <small>Equipo de Personas · AquaChile</small>
        `,
      }),
    });
    const result = await response.json();
    return { enviado: response.ok, detalle: result };
  } catch (err) {
    return { enviado: false, detalle: err.message };
  }
}

async function registrarPostulacion(ofertaId, payload) {
  const oferta = await obtenerOfertaPorId(ofertaId);
  if (oferta.estado !== "Publicada") {
    const err = new Error("Esta oferta ya no se encuentra abierta para postulaciones.");
    err.status = 400;
    throw err;
  }

  const carpetaPrivada = generarNombreCarpetaPrivada(payload.nombre_completo);
  const nombreArchivoLimpio = String(payload.cv_nombre).replace(/[^a-zA-Z0-9._-]/g, "_");
  const cvPath = `${carpetaPrivada}/${nombreArchivoLimpio}`;

  const base64Clean = String(payload.cv_base64).replace(/^data:[^;]+;base64,/, "");
  const fileBuffer = Buffer.from(base64Clean, "base64");

  // 1) Subir CV al bucket privado "cvs" dentro de la carpeta única del postulante
  const { error: uploadError } = await supabase.storage
    .from("cvs")
    .upload(cvPath, fileBuffer, {
      contentType: payload.cv_tipo || "application/pdf",
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Error al almacenar el CV en carpeta privada: ${uploadError.message}`);
  }

  // 2) Crear solicitud vinculada en el flujo de evaluación psicolaboral
  let solicitudId = null;
  const { data: solicitudCreada } = await supabase
    .from("solicitudes")
    .insert([
      {
        candidato: String(payload.nombre_completo).trim(),
        email: String(payload.correo).trim(),
        familia_cargo: oferta.familia,
        cargo: oferta.titulo,
        cv_path: cvPath,
        carpeta_path: carpetaPrivada,
        estado: "Pendiente",
      },
    ])
    .select("id")
    .single();

  if (solicitudCreada?.id) {
    solicitudId = solicitudCreada.id;
  }

  // 3) Guardar postulación vinculada a la oferta
  const nuevaPostulacion = {
    oferta_id: oferta.id,
    nombre_completo: String(payload.nombre_completo).trim(),
    correo: String(payload.correo).trim(),
    telefono: String(payload.telefono).trim(),
    carpeta_privada: carpetaPrivada,
    cv_path: cvPath,
    cv_nombre_original: payload.cv_nombre,
    solicitud_id: solicitudId,
  };

  const { data: postulacionGuardada, error: insertError } = await supabase
    .from("postulaciones")
    .insert([nuevaPostulacion])
    .select()
    .single();

  if (insertError) {
    throw new Error(`Error al registrar la postulación: ${insertError.message}`);
  }

  // 4) Notificación vía Resend
  const notificacion = await enviarNotificacionResend(postulacionGuardada, oferta);

  return {
    postulacion: postulacionGuardada,
    notificacion,
  };
}

async function listarPostulacionesRecientes() {
  const { data, error } = await supabase
    .from("postulaciones")
    .select(`
      *,
      ofertas (titulo, ubicacion, familia)
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

async function obtenerUrlDescargaCV(cvPath) {
  const { data, error } = await supabase.storage
    .from("cvs")
    .createSignedUrl(cvPath, 300); // válida por 5 minutos para usuario autenticado

  if (error || !data?.signedUrl) {
    const err = new Error("No se pudo generar el enlace seguro de descarga del CV.");
    err.status = 404;
    throw err;
  }
  return data.signedUrl;
}

module.exports = {
  listarOfertas,
  obtenerOfertaPorId,
  crearOferta,
  actualizarOferta,
  registrarPostulacion,
  listarPostulacionesRecientes,
  obtenerUrlDescargaCV,
  generarNombreCarpetaPrivada,
};