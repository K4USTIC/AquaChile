
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Layout compartido de las páginas públicas
import PublicLayout from "./components/PublicLayout/PublicLayout";

// Páginas públicas
import Home from "./components/Home/Home";
import Login from "./components/login/login";
import SolicitudEvaluacionForm from "./components/SolicitudEvaluacionForm/SolicitudEvaluacionForm";

// Entorno privado
import DashboardLayout from "./components/Layout/DashboardLayout";
import Dashboard from "./components/Dashboard/Dashboard";
import EvaluacionDetalle from "./components/EvaluacionDetalle/EvaluacionDetalle";
import Calendario from "./components/Calendario/Calendario";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* PÁGINAS PÚBLICAS CON NAVBAR COMPARTIDO */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/formulario" element={<SolicitudEvaluacionForm />} />
        </Route>

        {/* ENTORNO PRIVADO */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/:filtro" element={<Dashboard />} />
          <Route path="/evaluacion/:id" element={<EvaluacionDetalle />} />
          <Route path="/calendario" element={<Calendario />} />
        </Route>

        {/* RUTA NO ENCONTRADA */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
