
const { obtenerSupabase } = require("../config/supabase");

const TABLA = "solicitudes";

const ESTADOS_VALIDOS = [
  "Pendiente",
  "En Proceso",
  "Completada",
];

function comprobarError(error) {
  if (error) {
    throw new Error(`Error al gestionar solicitudes: ${error.message}`);
  }
}

async function listarSolicitudes() {
  const { data, error } = await obtenerSupabase()
    .from(TABLA)
    .select("*")
    .order("created_at", { ascending: false });

  comprobarError(error);
  return data;
}

async function obtenerSolicitud(id) {
  const { data, error } = await obtenerSupabase()
    .from(TABLA)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  comprobarError(error);

  if (!data) {
    const errorNoEncontrado = new Error("Solicitud no encontrada");
    errorNoEncontrado.status = 404;
    throw errorNoEncontrado;
  }

  return data;
}

async function crearSolicitud(datos) {
  const { data, error } = await obtenerSupabase()
    .from(TABLA)
    .insert({
      candidato: datos.candidato,
      email: datos.email || null,
      familia_cargo: datos.familia_cargo,
      cargo: datos.cargo,
      cv_path: datos.cv_path || null,
      estado: "Pendiente",
    })
    .select()
    .single();

  comprobarError(error);
  return data;
}

async function actualizarEstado(id, estado) {
  if (!ESTADOS_VALIDOS.includes(estado)) {
    const errorValidacion = new Error("Estado de solicitud no válido");
    errorValidacion.status = 400;
    throw errorValidacion;
  }

  const { data, error } = await obtenerSupabase()
    .from(TABLA)
    .update({ estado })
    .eq("id", id)
    .select()
    .maybeSingle();

  comprobarError(error);

  if (!data) {
    const errorNoEncontrado = new Error("Solicitud no encontrada");
    errorNoEncontrado.status = 404;
    throw errorNoEncontrado;
  }

  return data;
}

async function eliminarSolicitud(id) {
  const { data, error } = await obtenerSupabase()
    .from(TABLA)
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  comprobarError(error);

  if (!data) {
    const errorNoEncontrado = new Error("Solicitud no encontrada");
    errorNoEncontrado.status = 404;
    throw errorNoEncontrado;
  }

  return data;
}

module.exports = {
  listarSolicitudes,
  obtenerSolicitud,
  crearSolicitud,
  actualizarEstado,
  eliminarSolicitud,
  ESTADOS_VALIDOS,
};
