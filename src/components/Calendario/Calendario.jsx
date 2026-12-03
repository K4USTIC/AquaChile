
import React, { useEffect, useState } from "react";
import { listarEntrevistas } from "../../services/entrevistasService";
import "./Calendario.css";

function Calendario() {
  const [entrevistas, setEntrevistas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  useEffect(() => {
    let activo = true;

    listarEntrevistas()
      .then((datos) => {
        if (activo) setEntrevistas(datos);
      })
      .catch((error) => {
        if (activo) setErrorCarga(error.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString("es-CL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  function formatearHora(fecha) {
    return new Date(fecha).toLocaleTimeString("es-CL", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  const entrevistasProgramadas = entrevistas.filter(
    (entrevista) => entrevista.estado === "Programada"
  );

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Calendario de Entrevistas</h1>
        <p>Consulta y seguimiento de las entrevistas programadas</p>
      </header>

      <section className="dashboard-kpis">
        <div className="kpi-card">
          <h3>Total de Entrevistas</h3>
          <p className="kpi-number">{entrevistas.length}</p>
        </div>

        <div className="kpi-card info">
          <h3>Entrevistas Programadas</h3>
          <p className="kpi-number">{entrevistasProgramadas.length}</p>
        </div>
      </section>

      <section className="dashboard-table-section">
        <div className="table-header-controls">
          <h2>Listado de Entrevistas</h2>
        </div>

        {errorCarga && (
          <p role="alert" style={{ color: "#b91c1c", marginBottom: "1rem" }}>
            {errorCarga}
          </p>
        )}

        <table className="dashboard-table">
          <thead>
            <tr>
              <th>Candidato</th>
              <th>Cargo</th>
              <th>Fecha</th>
              <th>Hora de Inicio</th>
              <th>Hora de Término</th>
              <th>Estado</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", padding: "2rem" }}>
                  Cargando entrevistas...
                </td>
              </tr>
            ) : entrevistas.length > 0 ? (
              entrevistas.map((entrevista) => (
                <tr key={entrevista.id}>
                  <td>{entrevista.candidato}</td>
                  <td>{entrevista.cargo}</td>
                  <td>{formatearFecha(entrevista.fechaInicio)}</td>
                  <td>{formatearHora(entrevista.fechaInicio)}</td>
                  <td>{formatearHora(entrevista.fechaFin)}</td>
                  <td>
                    <span
                      className={`estado-badge estado-${entrevista.estado.toLowerCase()}`}
                    >
                      {entrevista.estado}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", padding: "2rem" }}>
                  Todavía no hay entrevistas programadas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default Calendario;
