
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:4000";

export async function iniciarSesion(correo, password) {
  const respuesta = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ correo, password }),
  });

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      resultado.message || "No fue posible iniciar sesión."
    );
  }

  const { token, usuario } = resultado.data;

  if (!token) {
    throw new Error("El servidor no entregó un token de autenticación.");
  }

  // La sesión se conserva en esta pestaña del navegador.
  sessionStorage.setItem("aquachile_token", token);
  sessionStorage.setItem("aquachile_usuario", JSON.stringify(usuario));

  return usuario;
}

export function cerrarSesion() {
  sessionStorage.removeItem("aquachile_token");
  sessionStorage.removeItem("aquachile_usuario");
}

export function obtenerToken() {
  return sessionStorage.getItem("aquachile_token");
}

export function obtenerUsuario() {
  const usuario = sessionStorage.getItem("aquachile_usuario");

  return usuario ? JSON.parse(usuario) : null;
}
