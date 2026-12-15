import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { obtenerUsuario } from "./services/authService";

// Layout compartido de las páginas públicas
import PublicLayout from "./components/PublicLayout/PublicLayout";

// Páginas públicas
import Home from "./components/Home/Home";
import Login from "./components/login/login";
import SolicitudEvaluacionForm from "./components/SolicitudEvaluacionForm/SolicitudEvaluacionForm";
import PortalOfertas from "./components/PortalOfertas/PortalOfertas";

// Entorno privado protegido con JWT
import DashboardLayout from "./components/Layout/DashboardLayout";
import Dashboard from "./components/Dashboard/Dashboard";
import EvaluacionDetalle from "./components/EvaluacionDetalle/EvaluacionDetalle";
import Calendario from "./components/Calendario/Calendario";
import GestionOfertas from "./components/GestionOfertas/GestionOfertas";
import PanelJefatura from "./components/PanelJefatura/PanelJefatura";

function RutaSoloOperativa({ children }) {
  const usuario = obtenerUsuario();
  const rol = String(usuario?.rol || "").toLowerCase();
  if (rol === "jefatura") {
    return <Navigate to="/jefatura" replace />;
  }
  return children;
}

function RutaSoloJefatura({ children }) {
  const usuario = obtenerUsuario();
  const rol = String(usuario?.rol || "").toLowerCase();
  if (rol !== "jefatura") {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* PÁGINAS PÚBLICAS CON NAVBAR COMPARTIDO */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/ofertas" element={<PortalOfertas />} />
          <Route path="/login" element={<Login />} />
          <Route path="/formulario" element={<SolicitudEvaluacionForm />} />
        </Route>

        {/* ENTORNO PRIVADO */}
        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={
              <RutaSoloOperativa>
                <Dashboard />
              </RutaSoloOperativa>
            }
          />
          <Route
            path="/dashboard/:filtro"
            element={
              <RutaSoloOperativa>
                <Dashboard />
              </RutaSoloOperativa>
            }
          />
          <Route path="/evaluacion/:id" element={<EvaluacionDetalle />} />
          <Route
            path="/calendario"
            element={
              <RutaSoloOperativa>
                <Calendario />
              </RutaSoloOperativa>
            }
          />
          <Route
            path="/gestion-ofertas"
            element={
              <RutaSoloOperativa>
                <GestionOfertas />
              </RutaSoloOperativa>
            }
          />
          <Route
            path="/jefatura"
            element={
              <RutaSoloJefatura>
                <PanelJefatura />
              </RutaSoloJefatura>
            }
          />
        </Route>

        {/* RUTA NO ENCONTRADA */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}