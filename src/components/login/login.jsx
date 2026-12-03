
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  validarFormularioLogin,
  formularioTieneErrores,
} from "../../utils/validaciones";
import { iniciarSesion } from "../../services/authService";
import "./login.css";

function Login() {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState("");
  const [cargando, setCargando] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorServidor("");

    const datosFormulario = { correo, password };
    const nuevosErrores = validarFormularioLogin(datosFormulario);

    setErrores(nuevosErrores);

    if (formularioTieneErrores(nuevosErrores)) {
      return;
    }

    try {
      setCargando(true);

      await iniciarSesion(correo, password);

      navigate("/dashboard");
    } catch (error) {
      setErrorServidor(error.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">AquaChile</h1>
          <p className="login-subtitle">
            Acceso Exclusivo Selección y Evaluación
          </p>
        </div>

        <form onSubmit={handleLogin} className="login-form" noValidate>
          <div className="form-group">
            <label htmlFor="correo">Correo Institucional</label>
            <input
              id="correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="usuario@aquachile.com"
              disabled={cargando}
            />

            {errores.correo && (
              <p className="login-error-text">{errores.correo}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={cargando}
            />

            {errores.password && (
              <p className="login-error-text">{errores.password}</p>
            )}
          </div>

          {errorServidor && (
            <p className="login-error-text" role="alert">
              {errorServidor}
            </p>
          )}

          <button
            type="submit"
            className="login-btn"
            disabled={cargando}
          >
            {cargando ? "Verificando..." : "Ingresar al Panel"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
