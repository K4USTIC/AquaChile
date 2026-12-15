import React, { useEffect, useState } from "react";
import {
  listarEntrevistas,
  reprogramarEntrevista,
} from "../../services/entrevistasService";
import "./Calendario.css";

function aInputDatetimeLocal(isoString) {
  if (!isoString) return "";
  const fecha = new Date(isoString);
  if (Number.isNaN(fecha.getTime())) return "";
  const offsetMs = fecha.getTimezoneOffset() * 60000;
  return new Date(fecha.getTime() - offsetMs).toISOString().slice(0, 16);
}

function Calendario() {
  const [entrevistas, setEntrevistas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  // Estados para reprogramar una entrevista existente
  const [entrevistaEditando, setEntrevistaEditando] = useState(null);
  const [nuevaFechaInicio, setNuevaFechaInicio] = useState("");
  const [nuevaFechaFin, setNuevaFechaFin] = useState("");
  const [guardandoCambio, setGuardandoCambio] = useState(false);
  const [errorReprogramar, setErrorReprogramar] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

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

  function abrirReprogramacion(entrevista) {
    setErrorReprogramar("");
    setMensajeExito("");
    setEntrevistaEditando(entrevista);
    setNuevaFechaInicio(aInputDatetimeLocal(entrevista.fechaInicio));
    setNuevaFechaFin(aInputDatetimeLocal(entrevista.fechaFin));
  }

  function cancelarReprogramacion() {
    setEntrevistaEditando(null);
    setNuevaFechaInicio("");
    setNuevaFechaFin("");
    setErrorReprogramar("");
  }

  async function manejarGuardarReprogramacion(e) {
    e.preventDefault();
    if (!entrevistaEditando) return;

    setErrorReprogramar("");
    setMensajeExito("");

    const inicio = new Date(nuevaFechaInicio);
    const fin = new Date(nuevaFechaFin);

    if (
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin <= inicio
    ) {
      setErrorReprogramar(
        "La hora de término debe ser posterior a la hora de inicio."
      );
      return;
    }

    if (inicio <= new Date()) {
      setErrorReprogramar(
        "La nueva fecha de entrevista debe ser posterior al momento actual."
      );
      return;
    }

    setGuardandoCambio(true);
    try {
      const actualizada = await reprogramarEntrevista({
        entrevistaId: entrevistaEditando.id,
        solicitudId: entrevistaEditando.solicitudId,
        googleEventId: entrevistaEditando.googleEventId,
        fechaInicio: inicio.toISOString(),
        fechaFin: fin.toISOString(),
      });

      setEntrevistas((prev) =>
        prev.map((item) => (item.id === actualizada.id ? actualizada : item))
      );

      setMensajeExito(
        `Entrevista de ${actualizada.candidato} reprogramada para el ${formatearFecha(actualizada.fechaInicio)} a las ${formatearHora(actualizada.fechaInicio)} hrs.`
      );
      cancelarReprogramacion();
    } catch (err) {
      setErrorReprogramar(err.message);
    } finally {
      setGuardandoCambio(false);
    }
  }

  const entrevistasActivas = entrevistas.filter((entrevista) =>
    ["Programada", "Reprogramada"].includes(entrevista.estado)
  );

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Calendario de Entrevistas</h1>
        <p>Consulta, acceso a Google Meet y reprogramación de entrevistas</p>
      </header>

      <section className="dashboard-kpis">
        <div className="kpi-card">
          <h3>Total de Entrevistas</h3>
          <p className="kpi-number">{entrevistas.length}</p>
        </div>

        <div className="kpi-card info">
          <h3>Entrevistas Programadas</h3>
          <p className="kpi-number">{entrevistasActivas.length}</p>
        </div>
      </section>

      {mensajeExito && (
        <div
          role="status"
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            fontWeight: 600,
          }}
        >
          {mensajeExito}
        </div>
      )}

      {entrevistaEditando && (
        <section
          style={{
            background: "#f8fafc",
            border: "1px solid #93c5fd",
            borderRadius: "12px",
            padding: "18px 20px",
            marginBottom: "20px",
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: "1.1rem", color: "#0a2540" }}>
            Reprogramar entrevista · {entrevistaEditando.candidato} ({entrevistaEditando.cargo})
          </h2>

          {errorReprogramar && (
            <p role="alert" style={{ color: "#b91c1c", fontWeight: 600 }}>
              {errorReprogramar}
            </p>
          )}

          <form
            onSubmit={manejarGuardarReprogramacion}
            style={{
              display: "flex",
              gap: "14px",
              flexWrap: "wrap",
              alignItems: "flex-end",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label htmlFor="reprog-inicio" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Nueva fecha y hora de inicio:
              </label>
              <input
                id="reprog-inicio"
                type="datetime-local"
                value={nuevaFechaInicio}
                onChange={(e) => setNuevaFechaInicio(e.target.value)}
                required
                style={{
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label htmlFor="reprog-fin" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                Nueva fecha y hora de término:
              </label>
              <input
                id="reprog-fin"
                type="datetime-local"
                value={nuevaFechaFin}
                onChange={(e) => setNuevaFechaFin(e.target.value)}
                required
                style={{
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="submit"
                disabled={guardandoCambio}
                style={{
                  background: "#0a2540",
                  color: "#ffffff",
                  border: "none",
                  padding: "9px 16px",
                  borderRadius: "8px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {guardandoCambio ? "Guardando..." : "Guardar nuevo horario"}
              </button>

              <button
                type="button"
                onClick={cancelarReprogramacion}
                disabled={guardandoCambio}
                style={{
                  background: "#ffffff",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  padding: "9px 14px",
                  borderRadius: "8px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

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
              <th>Google Meet</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", padding: "2rem" }}>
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
                    {entrevista.enlaceReunion ? (
                      <a
                        href={entrevista.enlaceReunion}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: "#0284c7",
                          fontWeight: 600,
                          textDecoration: "underline",
                        }}
                      >
                        Unirse a Meet
                      </a>
                    ) : (
                      <span style={{ color: "#64748b", fontSize: "0.85rem" }}>
                        No disponible
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`estado-badge estado-${entrevista.estado.toLowerCase()}`}
                    >
                      {entrevista.estado}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => abrirReprogramacion(entrevista)}
                      style={{
                        background: "#ffffff",
                        color: "#0a2540",
                        border: "1px solid #cbd5e1",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontSize: "0.84rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Reprogramar
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", padding: "2rem" }}>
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