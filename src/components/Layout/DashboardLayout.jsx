
import React from "react";
import { NavLink, Outlet, useNavigate, Navigate } from "react-router-dom";
import {
  cerrarSesion,
  obtenerToken,
  obtenerUsuario,
} from "../../services/authService";
import "./DashboardLayout.css";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const token = obtenerToken();
  const usuario = obtenerUsuario();

  // Impide acceder al panel sin una sesión iniciada.
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout-container">
      <header className="app-nav">
        <strong className="app-nav__brand">
          AquaChile · Portal Evaluadores
        </strong>

        <nav className="app-nav__links">
          <NavLink to="/dashboard" end>
            Todos
          </NavLink>

          <NavLink to="/dashboard/pendientes">
            Pendientes
          </NavLink>

          <NavLink to="/dashboard/en-proceso">
            En Proceso
          </NavLink>

          <NavLink to="/dashboard/completados">
            Completados
          </NavLink>

          <NavLink to="/calendario">
            Calendario
          </NavLink>
        </nav>

        <div className="app-nav__user-section">
          <span className="app-nav__user">
            {usuario?.rol || "Evaluador"}
          </span>

          <button className="btn-salir" onClick={salir}>
            Cerrar Sesión
          </button>
        </div>
      </header>

      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
