import React, { useState } from "react";
import { NavLink, Outlet, useNavigate, Navigate } from "react-router-dom";
import {
  cerrarSesion,
  obtenerToken,
  obtenerUsuario,
} from "../../services/authService";
import TutorialGuiado from "../TutorialGuiado/TutorialGuiado";
import "./DashboardLayout.css";

const STORAGE_TUTORIAL_KEY = "aquachile_tutorial_visto";

export default function DashboardLayout() {
  const navigate = useNavigate();
  const token = obtenerToken();
  const usuario = obtenerUsuario();
  const esJefatura = String(usuario?.rol || "").toLowerCase() === "jefatura";

  const [mostrarTutorial, setMostrarTutorial] = useState(() => {
    try {
      return !localStorage.getItem(STORAGE_TUTORIAL_KEY);
    } catch {
      return false;
    }
  });

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  function cerrarTutorial() {
    try {
      localStorage.setItem(STORAGE_TUTORIAL_KEY, "true");
    } catch {
      // Ignora restricciones de almacenamiento en modo privado
    }
    setMostrarTutorial(false);
  }

  function salir() {
    cerrarSesion();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout-container">
      <header className="app-nav">
        <strong className="app-nav__brand">
          AquaChile · {esJefatura ? "Panel Jefatura" : "Portal Evaluadores"}
        </strong>

        <nav className="app-nav__links">
          {esJefatura ? (
            <NavLink to="/jefatura" end>
              Dashboard Jefatura
            </NavLink>
          ) : (
            <>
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

              <NavLink to="/gestion-ofertas">
                Ofertas
              </NavLink>
            </>
          )}
        </nav>

        <div className="app-nav__user-section">
          <button
            type="button"
            className="btn-guia-rapida"
            onClick={() => setMostrarTutorial(true)}
          >
            ? Guía rápida
          </button>

          <span className="app-nav__user">
            {usuario?.rol || "Evaluador"}
            {esJefatura ? " · Solo lectura" : ""}
          </span>

          <button className="btn-salir" onClick={salir}>
            Cerrar Sesión
          </button>
        </div>
      </header>

      <main className="page-content">
        <Outlet />
      </main>

      <TutorialGuiado
        abierto={mostrarTutorial}
        onCerrar={cerrarTutorial}
        rolUsuario={usuario?.rol}
      />
    </div>
  );
}