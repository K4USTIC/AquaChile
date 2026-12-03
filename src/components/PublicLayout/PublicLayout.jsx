import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import "./PublicLayout.css";

export default function PublicLayout() {
  const navigate = useNavigate();

  return (
    <div className="public-layout">
      <nav className="home-navbar">
        <div
          className="logo"
          onClick={() => navigate("/")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              navigate("/");
            }
          }}
        >
          AQUACHILE
        </div>

        <div className="navbar-buttons">
          <button
            className="nav-btn"
            onClick={() => navigate("/formulario")}
          >
            FORMULARIO
          </button>

          <button
            className="nav-btn nav-btn-outline"
            onClick={() => navigate("/login")}
          >
            LOGIN
          </button>
        </div>
      </nav>

      <main className="public-content">
        <Outlet />
      </main>
    </div>
  );
}