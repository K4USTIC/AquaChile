import React, { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import TutorialGuiado from "../TutorialGuiado/TutorialGuiado";
import "./PublicLayout.css";

export default function PublicLayout() {
  const [mostrarGuia, setMostrarGuia] = useState(false);

  return (
    <div className="public-layout">
      <header className="public-nav">
        <strong className="public-nav__brand">
          AquaChile · Selección de Personal
        </strong>

        <nav className="public-nav__links">
          <NavLink to="/" end>
            Inicio
          </NavLink>

          <NavLink to="/ofertas">
            Portal de Ofertas
          </NavLink>

          <NavLink to="/formulario">
            Solicitud Interna
          </NavLink>

          <NavLink to="/login">
            Gestión Interna
          </NavLink>

          <button
            type="button"
            className="btn-guia-rapida"
            onClick={() => setMostrarGuia(true)}
          >
            ? Guía rápida
          </button>
        </nav>
      </header>

      <main className="public-content">
        <Outlet />
      </main>

      <TutorialGuiado
        abierto={mostrarGuia}
        onCerrar={() => setMostrarGuia(false)}
        modo="publico"
      />
    </div>
  );
}