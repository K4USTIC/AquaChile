import { obtenerToken } from "./authService";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:4000/api";

function authHeaders() {
  const token = obtenerToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function obtenerOfertasPublicas(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.q) params.append("q", filtros.q);
  if (filtros.familia) params.append("familia", filtros.familia);
  if (filtros.ubicacion) params.append("ubicacion", filtros.ubicacion);
  if (filtros.modalidad) params.append("modalidad", filtros.modalidad);

  const queryString = params.toString();
  const url = `${API_URL}/ofertas${queryString ? `?${queryString}` : ""}`;

  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Error al cargar las ofertas laborales.");
  }
  return json.data;
}

export async function obtenerOfertasInternas() {
  const res = await fetch(`${API_URL}/ofertas/admin/todas`, {
    headers: authHeaders(),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Error al obtener ofertas internas.");
  }
  return json.data;
}

export async function crearNuevaOferta(datos) {
  const res = await fetch(`${API_URL}/ofertas`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(datos),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Error al crear la oferta.");
  }
  return json.data;
}

export async function actualizarOfertaExistente(id, cambios) {
  const res = await fetch(`${API_URL}/ofertas/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(cambios),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Error al actualizar la oferta.");
  }
  return json.data;
}

export async function enviarPostulacionPublica(ofertaId, payload) {
  const res = await fetch(`${API_URL}/ofertas/${ofertaId}/postular`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "No se pudo completar la postulación.");
  }
  return json;
}

export async function obtenerPostulacionesInternas() {
  const res = await fetch(`${API_URL}/ofertas/admin/postulaciones`, {
    headers: authHeaders(),
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "Error al cargar postulaciones recibidas.");
  }
  return json.data;
}

export async function obtenerEnlaceDescargaCV(cvPath) {
  const res = await fetch(
    `${API_URL}/ofertas/admin/cv-url?path=${encodeURIComponent(cvPath)}`,
    { headers: authHeaders() }
  );
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.message || "No se pudo obtener el CV privado.");
  }
  return json.signedUrl;
}
