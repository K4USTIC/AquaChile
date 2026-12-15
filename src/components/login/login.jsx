import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  iniciarSesion,
  iniciarSesionEntraID,
} from "../../services/authService";
import "./login.css";

const CUENTAS_ENTRA_DEMO = [
  {
    email: "analista@aquachile.cl",
    rol: "Analista",
    cargo: "Reclutamiento y Selección",
  },
  {
    email: "evaluador@aquachile.cl",
    rol: "Evaluador",
    cargo: "Evaluación Psicolaboral",
  },
  {
    email: "jefatura@aquachile.cl",
    rol: "Jefatura",
    cargo: "Supervisión e Indicadores (Solo lectura)",
  },
];

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("evaluador@aquachile.cl");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [mostrarEntraID, setMostrarEntraID] = useState(false);

  function redirigirPorRol(usuario) {
    const rol = String(usuario?.rol || "").toLowerCase();
    if (rol === "jefatura") {
      navigate("/jefatura", { replace: true });
    } else {
      navigate("/dashboard", { replace: true });
    }
  }

  async function manejarLogin(e) {
    e.preventDefault();
    setError("");

    const correo = email.trim().toLowerCase();
    if (!correo.endsWith("@aquachile.cl") && correo !== "evaluador@aquachile.com") {
      setError("Debes utilizar un correo corporativo con dominio @aquachile.cl.");
      return;
    }
    if (!password) {
      setError("Ingresa tu contraseña corporativa.");
      return;
    }

    setCargando(true);
    try {
      const usuario = await iniciarSesion(correo, password);
      redirigirPorRol(usuario);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  async function ingresarConEntraID(cuenta) {
    setError("");
    setCargando(true);
    try {
      const usuario = await iniciarSesionEntraID(cuenta.email);
      redirigirPorRol(usuario);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <h1>AquaChile</h1>
          <p>Acceso Exclusivo Selección y Evaluación</p>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={manejarLogin} noValidate>
          <div className="login-field">
            <label htmlFor="correo_institucional">Correo Institucional</label>
            <input
              id="correo_institucional"
              type="email"
              className="login-input"
              placeholder="usuario@aquachile.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <span className="login-hint">
              Dominio corporativo habilitado: @aquachile.cl
            </span>
          </div>

          <div className="login-field">
            <label htmlFor="password_institucional">Contraseña</label>
            <input
              id="password_institucional"
              type="password"
              className="login-input"
              placeholder="•••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn-login-submit"
            disabled={cargando}
          >
            {cargando ? "Validando acceso..." : "Ingresar al Panel"}
          </button>
        </form>

        <div className="login-divider">o acceso corporativo SSO</div>

        <button
          type="button"
          className="btn-entra-id"
          disabled={cargando}
          onClick={() => setMostrarEntraID((prev) => !prev)}
        >
          <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
            <rect x="1" y="1" width="9" height="9" fill="#f25022" />
            <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
            <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
            <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
          </svg>
          Continuar con Microsoft Entra ID (Simulado)
        </button>

        {mostrarEntraID && (
          <div className="entra-panel">
            <p className="entra-panel__titulo">
              Selecciona una cuenta corporativa de prueba (@aquachile.cl):
            </p>
            <div className="entra-cuentas">
              {CUENTAS_ENTRA_DEMO.map((cuenta) => (
                <button
                  key={cuenta.email}
                  type="button"
                  className="entra-cuenta-btn"
                  disabled={cargando}
                  onClick={() => ingresarConEntraID(cuenta)}
                >
                  <div>
                    <span className="entra-cuenta-correo">{cuenta.email}</span>
                    <span className="entra-cuenta-cargo">{cuenta.cargo}</span>
                  </div>
                  <span className="entra-rol-pill">{cuenta.rol}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}