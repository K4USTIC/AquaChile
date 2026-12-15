import React, { useEffect, useMemo, useState } from "react";
import { obtenerToken } from "../../services/authService";
import "./PanelJefatura.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
const DIAS_LIMITE_PLAZO = 5;

function calcularDiasTranscurridos(fechaStr) {
  if (!fechaStr) return 0;
  const inicio = new Date(fechaStr);
  const hoy = new Date();
  const diff = Math.floor((hoy - inicio) / (1000 * 60 * 60 * 24));
  return diff < 0 ? 0 : diff;
}

export default function PanelJefatura() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [ofertas, setOfertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [filtroArea, setFiltroArea] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  useEffect(() => {
    async function cargarIndicadores() {
      setCargando(true);
      setError("");
      try {
        const headers = { Authorization: `Bearer ${obtenerToken()}` };
        const [resSol, resOfe] = await Promise.all([
          fetch(`${API_URL}/solicitudes`, { headers }),
          fetch(`${API_URL}/ofertas/admin/todas`, { headers }),
        ]);

        const jsonSol = await resSol.json();
        const jsonOfe = await resOfe.json();

        const listaSolicitudes = Array.isArray(jsonSol)
          ? jsonSol
          : jsonSol.data || [];
        const listaOfertas = Array.isArray(jsonOfe)
          ? jsonOfe
          : jsonOfe.data || [];

        setSolicitudes(listaSolicitudes);
        setOfertas(listaOfertas);
      } catch (err) {
        setError("No se pudieron cargar los indicadores de gestión.");
      } finally {
        setCargando(false);
      }
    }

    cargarIndicadores();
  }, []);

  const areasDisponibles = useMemo(() => {
    const setAreas = new Set(
      solicitudes.map((s) => s.familia_cargo).filter(Boolean)
    );
    return Array.from(setAreas);
  }, [solicitudes]);

  const solicitudesEnriquecidas = useMemo(() => {
    return solicitudes.map((s) => {
      const dias = calcularDiasTranscurridos(s.fecha_solicitud || s.created_at);
      const atrasado =
        s.estado !== "Completada" && dias > DIAS_LIMITE_PLAZO;
      return {
        ...s,
        diasTranscurridos: dias,
        atrasado,
      };
    });
  }, [solicitudes]);

  const filtradas = useMemo(() => {
    return solicitudesEnriquecidas.filter((s) => {
      if (filtroArea && s.familia_cargo !== filtroArea) return false;
      if (filtroEstado === "Atrasados") return s.atrasado;
      if (filtroEstado && s.estado !== filtroEstado) return false;
      return true;
    });
  }, [solicitudesEnriquecidas, filtroArea, filtroEstado]);

  const totalPostulaciones = useMemo(
    () =>
      ofertas.reduce(
        (acc, o) => acc + (Number(o.total_postulaciones) || 0),
        0
      ),
    [ofertas]
  );

  const pendientes = solicitudesEnriquecidas.filter(
    (s) => s.estado === "Pendiente"
  ).length;
  const enProceso = solicitudesEnriquecidas.filter(
    (s) => s.estado === "En Proceso"
  ).length;
  const completadas = solicitudesEnriquecidas.filter(
    (s) => s.estado === "Completada"
  ).length;
  const atrasados = solicitudesEnriquecidas.filter((s) => s.atrasado).length;

  const cargaPorArea = useMemo(() => {
    const mapa = {};
    solicitudesEnriquecidas.forEach((s) => {
      const area = s.familia_cargo || "Sin área";
      mapa[area] = (mapa[area] || 0) + 1;
    });
    return Object.entries(mapa).sort((a, b) => b[1] - a[1]);
  }, [solicitudesEnriquecidas]);

  return (
    <section className="panel-jefatura">
      <div className="jefatura-banner">
        <span>
          Supervisión ejecutiva de reclutamiento, carga de trabajo y cumplimiento de plazos (SLA: {DIAS_LIMITE_PLAZO} días).
        </span>
        <span className="jefatura-lock-pill">
          Modo Jefatura · Solo Consulta (Edición bloqueada)
        </span>
      </div>

      <div className="jefatura-header">
        <div>
          <h1>Dashboard de Jefatura y Gestión</h1>
          <p>
            Indicadores consolidados en tiempo real sin permisos de modificación sobre evaluaciones
          </p>
        </div>

        <div className="jefatura-filtros">
          <select
            aria-label="Filtrar por área"
            className="jefatura-select"
            value={filtroArea}
            onChange={(e) => setFiltroArea(e.target.value)}
          >
            <option value="">Todas las áreas</option>
            {areasDisponibles.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por estado"
            className="jefatura-select"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="En Proceso">En Proceso</option>
            <option value="Completada">Completada</option>
            <option value="Atrasados">Casos atrasados (&gt; {DIAS_LIMITE_PLAZO} días)</option>
          </select>
        </div>
      </div>

      {error && <div className="gestion-alerta-error">{error}</div>}

      <div className="jefatura-kpis">
        <div className="kpi-card">
          <span className="kpi-label">Postulaciones Portal</span>
          <span className="kpi-valor">{totalPostulaciones}</span>
        </div>

        <div className="kpi-card kpi-card--warn">
          <span className="kpi-label">Solicitudes Pendientes</span>
          <span className="kpi-valor">{pendientes}</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Procesos en Curso</span>
          <span className="kpi-valor">{enProceso}</span>
        </div>

        <div className="kpi-card kpi-card--ok">
          <span className="kpi-label">Evaluaciones Finalizadas</span>
          <span className="kpi-valor">{completadas}</span>
        </div>

        <div className="kpi-card kpi-card--alerta">
          <span className="kpi-label">Casos Atrasados</span>
          <span className="kpi-valor">{atrasados}</span>
        </div>
      </div>

      <div className="jefatura-grid-2">
        <div className="jefatura-box">
          <h2>Carga de trabajo por área / familia de cargo</h2>
          {cargaPorArea.length === 0 ? (
            <p style={{ color: "#64748b" }}>Sin datos registrados.</p>
          ) : (
            cargaPorArea.map(([area, cantidad]) => {
              const pct =
                solicitudesEnriquecidas.length > 0
                  ? Math.round((cantidad / solicitudesEnriquecidas.length) * 100)
                  : 0;
              return (
                <div key={area} className="carga-item">
                  <div className="carga-item__top">
                    <span>{area}</span>
                    <span>
                      {cantidad} solicitud(es) ({pct}%)
                    </span>
                  </div>
                  <div className="carga-bar">
                    <div
                      className="carga-bar__fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="jefatura-box">
          <h2>Resumen de vacantes publicadas</h2>
          <p style={{ color: "#475569", fontSize: "0.9rem", marginTop: 0 }}>
            Estado actual de las ofertas laborales activas en el portal público:
          </p>
          <ul style={{ paddingLeft: "18px", color: "#1e293b", lineHeight: 1.7 }}>
            <li>
              <strong>Ofertas publicadas:</strong>{" "}
              {ofertas.filter((o) => o.estado === "Publicada").length}
            </li>
            <li>
              <strong>Ofertas en borrador:</strong>{" "}
              {ofertas.filter((o) => o.estado === "Borrador").length}
            </li>
            <li>
              <strong>Ofertas cerradas:</strong>{" "}
              {ofertas.filter((o) => o.estado === "Cerrada").length}
            </li>
            <li>
              <strong>Tasa de finalización de evaluaciones:</strong>{" "}
              {solicitudesEnriquecidas.length > 0
                ? `${Math.round(
                    (completadas / solicitudesEnriquecidas.length) * 100
                  )}%`
                : "0%"}
            </li>
          </ul>
        </div>
      </div>

      <div className="tabla-aqua-wrapper">
        <table className="tabla-aqua">
          <thead>
            <tr>
              <th>ID</th>
              <th>Candidato</th>
              <th>Cargo / Área</th>
              <th>Estado</th>
              <th>Tiempo transcurrido</th>
              <th>Control de Plazo</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="6" className="tabla-vacia">
                  Cargando seguimiento de casos...
                </td>
              </tr>
            ) : filtradas.length === 0 ? (
              <tr>
                <td colSpan="6" className="tabla-vacia">
                  No hay solicitudes que coincidan con el filtro seleccionado.
                </td>
              </tr>
            ) : (
              filtradas.map((sol) => (
                <tr key={sol.id}>
                  <td>
                    <strong>{sol.id}</strong>
                  </td>
                  <td>
                    <span className="cargo-titulo">{sol.candidato}</span>
                    <span className="cargo-sub">{sol.email || "Sin correo"}</span>
                  </td>
                  <td>
                    <span className="cargo-titulo">{sol.cargo}</span>
                    <span className="cargo-sub">{sol.familia_cargo}</span>
                  </td>
                  <td>{sol.estado}</td>
                  <td>{sol.diasTranscurridos} día(s)</td>
                  <td>
                    {sol.estado === "Completada" ? (
                      <span className="plazo-badge plazo-badge--cerrado">
                        Finalizado
                      </span>
                    ) : sol.atrasado ? (
                      <span className="plazo-badge plazo-badge--atrasado">
                        Atrasado (&gt; {DIAS_LIMITE_PLAZO}d)
                      </span>
                    ) : (
                      <span className="plazo-badge plazo-badge--tiempo">
                        En plazo
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}