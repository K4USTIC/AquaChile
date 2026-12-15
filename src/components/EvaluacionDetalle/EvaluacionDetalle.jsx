import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  obtenerSolicitud,
  guardarEvaluacion,
  subirTranscripcion,
  obtenerUrlCV,
} from "../../services/solicitudesService";
import { programarEntrevista } from "../../services/entrevistasService";
import { obtenerToken, obtenerUsuario } from "../../services/authService";
import "./EvaluacionDetalle.css";

const API_URL = `${process.env.REACT_APP_API_URL || "http://localhost:4000"}/api`;

const EVALUADORES_DISPONIBLES = [
  "Matías Vera (evaluador@aquachile.cl)",
  "Camila Soto (analista@aquachile.cl)",
  "Fernanda Lagos (evaluador2@aquachile.cl)",
];

function EvaluacionDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const usuario = obtenerUsuario();
  const esJefatura = String(usuario?.rol || "").toLowerCase() === "jefatura";

  const [datosCandidato, setDatosCandidato] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [informe, setInforme] = useState("");
  const [resultado, setResultado] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState("");
  const [errorCV, setErrorCV] = useState("");

  // Asignación de evaluador
  const [evaluadorAsignado, setEvaluadorAsignado] = useState(
    EVALUADORES_DISPONIBLES[0]
  );
  const [asignando, setAsignando] = useState(false);
  const [mensajeAsignacion, setMensajeAsignacion] = useState("");

  // Bitácora persistente
  const [bitacora, setBitacora] = useState([]);
  const [notaBitacora, setNotaBitacora] = useState("");
  const [guardandoBitacora, setGuardandoBitacora] = useState(false);

  // IA responsable con revisión humana
  const [cargandoIA, setCargandoIA] = useState(false);
  const [sugerenciaIA, setSugerenciaIA] = useState("");
  const [revisionHumanaIA, setRevisionHumanaIA] = useState(false);
  const [errorIA, setErrorIA] = useState("");

  // Estados para la transcripción / anotaciones de la entrevista
  const [archivoTranscripcion, setArchivoTranscripcion] = useState(null);
  const [autorizaTranscripcion, setAutorizaTranscripcion] = useState(false);
  const [subiendoTranscripcion, setSubiendoTranscripcion] = useState(false);
  const [errorTranscripcion, setErrorTranscripcion] = useState("");
  const [mensajeTranscripcion, setMensajeTranscripcion] = useState("");

  // Estados para programar entrevistas
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [programando, setProgramando] = useState(false);
  const [errorEntrevista, setErrorEntrevista] = useState("");
  const [mensajeEntrevista, setMensajeEntrevista] = useState("");

  async function cargarBitacora() {
    try {
      const res = await fetch(`${API_URL}/solicitudes/${id}/bitacora`, {
        headers: { Authorization: `Bearer ${obtenerToken()}` },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setBitacora(json.data || []);
      }
    } catch {
      // Silencioso si aún no hay registros
    }
  }

  // Cargamos los datos del candidato y su bitácora
  useEffect(() => {
    let activo = true;
    setCargando(true);
    setErrorCarga("");

    obtenerSolicitud(id)
      .then((solicitud) => {
        if (!activo) return;

        setDatosCandidato(solicitud);
        if (solicitud?.evaluador_asignado || solicitud?.evaluadorAsignado) {
          setEvaluadorAsignado(
            solicitud.evaluador_asignado || solicitud.evaluadorAsignado
          );
        }

        if (solicitud?.evaluacion) {
          setResultado(solicitud.evaluacion.resultado);
          setInforme(solicitud.evaluacion.informe);
        }
      })
      .catch((error) => {
        if (activo) setErrorCarga(error.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    cargarBitacora();

    return () => {
      activo = false;
    };
  }, [id]);

  // Asignar evaluador y disparar correo Resend
  const handleAsignarEvaluador = async () => {
    if (esJefatura) return;
    setAsignando(true);
    setMensajeAsignacion("");
    try {
      const res = await fetch(`${API_URL}/solicitudes/${id}/asignar`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${obtenerToken()}`,
        },
        body: JSON.stringify({
          evaluador_asignado: evaluadorAsignado,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "No se pudo asignar el evaluador.");
      }
      setMensajeAsignacion(
        `Evaluador asignado (${evaluadorAsignado}). Registro guardado en bitácora y notificación procesada.`
      );
      await cargarBitacora();
    } catch (err) {
      setMensajeAsignacion(`Error: ${err.message}`);
    } finally {
      setAsignando(false);
    }
  };

  // Agregar registro a bitácora
  const handleAgregarBitacora = async (e) => {
    e.preventDefault();
    if (esJefatura || !notaBitacora.trim()) return;
    setGuardandoBitacora(true);
    try {
      const res = await fetch(`${API_URL}/solicitudes/${id}/bitacora`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${obtenerToken()}`,
        },
        body: JSON.stringify({
          accion: `Observación (${datosCandidato.estado})`,
          detalle: notaBitacora.trim(),
        }),
      });
      if (res.ok) {
        setNotaBitacora("");
        await cargarBitacora();
      }
    } finally {
      setGuardandoBitacora(false);
    }
  };

  // Consultar apoyo orientativo de IA real (Gemini)
  const handleAnalizarConIA = async () => {
    if (esJefatura) return;
    setCargandoIA(true);
    setErrorIA("");
    setRevisionHumanaIA(false);

    try {
      const res = await fetch(`${API_URL}/ia/generar-preguntas`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${obtenerToken()}`,
        },
        body: JSON.stringify({ id }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(
          json.message || "Error al comunicarse con el servicio de IA (Gemini)."
        );
      }

      const crudo =
        json.data?.preguntas ??
        json.preguntas ??
        json.data?.analisis ??
        json.analisis ??
        json.data ??
        json.sugerencia;

      let textoFormateado = "";
      if (Array.isArray(crudo)) {
        textoFormateado = crudo
          .map((item, idx) =>
            typeof item === "string"
              ? `${idx + 1}. ${item}`
              : `${idx + 1}. ${item.pregunta || item.texto || JSON.stringify(item)}`
          )
          .join("\n");
      } else if (crudo && typeof crudo === "object") {
        textoFormateado = JSON.stringify(crudo, null, 2);
      } else {
        textoFormateado = String(crudo || "");
      }

      if (!textoFormateado.trim()) {
        throw new Error("Gemini no devolvió preguntas para esta solicitud.");
      }

      setSugerenciaIA(textoFormateado);
    } catch (err) {
      setErrorIA(err.message);
    } finally {
      setCargandoIA(false);
    }
  };

  const handleAplicarSugerenciaIA = () => {
    if (!revisionHumanaIA) return;
    setInforme((prev) =>
      prev
        ? `${prev}\n\n[Apoyo IA revisado por evaluador]\n${sugerenciaIA}`
        : `[Apoyo IA revisado por evaluador]\n${sugerenciaIA}`
    );
  };

  // Guardar evaluación psicolaboral
  const handleGuardar = async (e) => {
    e.preventDefault();
    if (esJefatura) return;
    setErrorGuardado("");
    setGuardando(true);

    try {
      await guardarEvaluacion(id, { resultado, informe });

      await fetch(`${API_URL}/solicitudes/${id}/bitacora`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${obtenerToken()}`,
        },
        body: JSON.stringify({
          accion: "Cierre de evaluación",
          detalle: `Resultado emitido: ${resultado}. Informe archivado en carpeta privada.`,
        }),
      });

      alert(`¡Informe guardado con éxito para la solicitud ${id}!`);
      navigate("/dashboard");
    } catch (error) {
      setErrorGuardado(error.message);
      setGuardando(false);
    }
  };

  // Descargar CV
  const handleDescargarCV = async () => {
    setErrorCV("");

    try {
      const url = await obtenerUrlCV(datosCandidato.cvPath);
      window.open(url, "_blank", "noopener");
    } catch (error) {
      setErrorCV(error.message);
    }
  };

  // Subir transcripción o anotaciones a la carpeta del postulante
  const handleSubirTranscripcion = async (e) => {
    e.preventDefault();
    if (esJefatura) return;
    setErrorTranscripcion("");
    setMensajeTranscripcion("");

    if (!archivoTranscripcion) {
      setErrorTranscripcion("Selecciona un archivo de transcripción (.txt o PDF).");
      return;
    }

    setSubiendoTranscripcion(true);

    try {
      await subirTranscripcion(id, archivoTranscripcion, {
        autorizado: autorizaTranscripcion,
      });
      setMensajeTranscripcion("Transcripción guardada en la carpeta del postulante.");
      setArchivoTranscripcion(null);
      setAutorizaTranscripcion(false);
      e.target.reset();
      await cargarBitacora();
    } catch (error) {
      setErrorTranscripcion(error.message);
    } finally {
      setSubiendoTranscripcion(false);
    }
  };

  // Programar entrevista
  const handleProgramarEntrevista = async (e) => {
    e.preventDefault();
    if (esJefatura) return;
    setErrorEntrevista("");
    setMensajeEntrevista("");

    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);

    if (
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin <= inicio
    ) {
      setErrorEntrevista(
        "La hora de término debe ser posterior a la hora de inicio."
      );
      return;
    }

    if (inicio <= new Date()) {
      setErrorEntrevista(
        "La entrevista debe programarse para una fecha futura."
      );
      return;
    }

    setProgramando(true);

    try {
      const respuesta = await programarEntrevista({
        solicitudId: id,
        fechaInicio: inicio.toISOString(),
        fechaFin: fin.toISOString(),
      });

      setMensajeEntrevista(
        respuesta.mensaje || "Entrevista programada correctamente."
      );

      setFechaInicio("");
      setFechaFin("");
      await cargarBitacora();
    } catch (error) {
      setErrorEntrevista(error.message);
    } finally {
      setProgramando(false);
    }
  };

  if (cargando) {
    return (
      <div className="evaluacion-container">
        <p>Cargando solicitud...</p>
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="evaluacion-container">
        <h2>Error: No se pudo cargar la solicitud</h2>
        <p role="alert">{errorCarga}</p>
        <button className="btn-volver" onClick={() => navigate("/dashboard")}>
          ← Volver al Dashboard
        </button>
      </div>
    );
  }

  if (!datosCandidato) {
    return (
      <div className="evaluacion-container">
        <h2>Error: Solicitud no encontrada</h2>
        <button className="btn-volver" onClick={() => navigate("/dashboard")}>
          ← Volver al Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="evaluacion-container">
      <header className="evaluacion-header">
        <button
          className="btn-volver"
          onClick={() => navigate(esJefatura ? "/jefatura" : "/dashboard")}
        >
          ← Volver
        </button>
        <h1>Evaluación de Candidato</h1>
        <p className="solicitud-id">Solicitud: {datosCandidato.id}</p>
      </header>

      {esJefatura && (
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #93c5fd",
            color: "#1e3a8a",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "18px",
            fontWeight: 600,
          }}
        >
          Perfil Jefatura activo: vista en modo solo lectura. Las modificaciones, asignaciones y emisiones de informe están bloqueadas.
        </div>
      )}

      <div className="evaluacion-grid">
        <div className="panel-datos">
          <h2>Datos de Postulación</h2>

          <div className="dato-item">
            <strong>Candidato:</strong> {datosCandidato.candidato}
          </div>

          <div className="dato-item">
            <strong>Familia de Cargo:</strong> {datosCandidato.familiaCargo}
          </div>

          <div className="dato-item">
            <strong>Cargo Específico:</strong> {datosCandidato.cargo}
          </div>

          <div className="dato-item">
            <strong>Fecha Solicitud:</strong> {datosCandidato.fechaSolicitud}
          </div>

          <div className="dato-item">
            <strong>Estado Actual:</strong> {datosCandidato.estado}
          </div>

          {/* Asignación de Evaluador Responsable */}
          <div className="adjuntos-seccion">
            <h3>Evaluador Responsable</h3>
            <div className="form-group">
              <label htmlFor="select-evaluador">Profesional asignado:</label>
              <select
                id="select-evaluador"
                value={evaluadorAsignado}
                disabled={esJefatura || asignando}
                onChange={(e) => setEvaluadorAsignado(e.target.value)}
              >
                {EVALUADORES_DISPONIBLES.map((ev) => (
                  <option key={ev} value={ev}>
                    {ev}
                  </option>
                ))}
              </select>
            </div>

            {!esJefatura && (
              <button
                type="button"
                className="btn-guardar"
                disabled={asignando}
                onClick={handleAsignarEvaluador}
              >
                {asignando ? "Asignando..." : "Asignar y notificar (Resend)"}
              </button>
            )}

            {mensajeAsignacion && (
              <p role="status" style={{ color: "#166534", marginTop: "8px" }}>
                {mensajeAsignacion}
              </p>
            )}
          </div>

          <div className="adjuntos-seccion">
            <h3>Archivos Adjuntos</h3>

            <button
              className="btn-descargar"
              onClick={handleDescargarCV}
              disabled={!datosCandidato.cvPath}
              title={
                datosCandidato.cvPath
                  ? ""
                  : "Esta solicitud no tiene CV adjunto"
              }
            >
              Descargar CV de {datosCandidato.candidato.split(" ")[0]} (PDF)
            </button>

            {errorCV && <p role="alert">{errorCV}</p>}
          </div>

          {/* Transcripción o anotaciones de la entrevista */}
          {!esJefatura && (
            <div className="adjuntos-seccion">
              <h3>Transcripción de la entrevista</h3>

              <p>
                Se guarda en la carpeta privada del postulante, junto al CV y al
                informe psicolaboral.
              </p>

              <form onSubmit={handleSubirTranscripcion}>
                <div className="form-group">
                  <label htmlFor="archivo-transcripcion">
                    Archivo (.txt o PDF, máx. 5 MB):
                  </label>

                  <input
                    id="archivo-transcripcion"
                    type="file"
                    accept=".txt,.pdf,text/plain,application/pdf"
                    onChange={(e) =>
                      setArchivoTranscripcion(e.target.files?.[0] || null)
                    }
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="autoriza-transcripcion">
                    <input
                      id="autoriza-transcripcion"
                      type="checkbox"
                      checked={autorizaTranscripcion}
                      onChange={(e) => setAutorizaTranscripcion(e.target.checked)}
                    />{" "}
                    Confirmo que cuento con autorización del candidato para usar
                    esta transcripción.
                  </label>
                </div>

                {errorTranscripcion && (
                  <p role="alert" style={{ color: "#b91c1c" }}>
                    {errorTranscripcion}
                  </p>
                )}

                {mensajeTranscripcion && (
                  <p role="status" style={{ color: "#166534" }}>
                    {mensajeTranscripcion}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-guardar"
                  disabled={subiendoTranscripcion}
                >
                  {subiendoTranscripcion ? "Subiendo..." : "Guardar transcripción"}
                </button>
              </form>
            </div>
          )}

          {/* Programación de entrevistas */}
          {!esJefatura && (
            <div className="adjuntos-seccion">
              <h3>Programar entrevista</h3>

              <p>
                Selecciona la fecha y el horario para agendar una entrevista
                en el calendario institucional.
              </p>

              <form onSubmit={handleProgramarEntrevista}>
                <div className="form-group">
                  <label htmlFor="fecha-inicio">
                    Fecha y hora de inicio:
                  </label>

                  <input
                    id="fecha-inicio"
                    type="datetime-local"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="fecha-fin">
                    Fecha y hora de término:
                  </label>

                  <input
                    id="fecha-fin"
                    type="datetime-local"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    required
                  />
                </div>

                {errorEntrevista && (
                  <p role="alert" style={{ color: "#b91c1c" }}>
                    {errorEntrevista}
                  </p>
                )}

                {mensajeEntrevista && (
                  <p role="status" style={{ color: "#166534" }}>
                    {mensajeEntrevista}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-guardar"
                  disabled={programando}
                >
                  {programando ? "Programando..." : "Programar entrevista"}
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="panel-informe">
          <h2>Informe Psicolaboral</h2>

          <p>
            Al guardar, el informe también queda archivado en la carpeta
            privada del postulante.
          </p>

          {/* Módulo de IA Responsable con Revisión Humana */}
          {!esJefatura && (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                padding: "14px 16px",
                marginBottom: "18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <strong style={{ color: "#0a2540" }}>
                  Asistente IA de Apoyo Laboral (Gemini)
                </strong>
                <button
                  type="button"
                  className="btn-descargar"
                  disabled={cargandoIA}
                  onClick={handleAnalizarConIA}
                >
                  {cargandoIA
                    ? "Generando síntesis..."
                    : "Generar sugerencia orientativa"}
                </button>
              </div>

              <p style={{ fontSize: "0.82rem", color: "#475569", margin: "8px 0" }}>
                <strong>Criterios:</strong> coherencia con familia de cargo y preguntas sugeridas.{" "}
                <strong>Sesgos y limitaciones:</strong> análisis textual orientativo sujeto a posibles sesgos léxicos; prohibido el descarte automático.
              </p>

              {errorIA && (
                <p role="alert" style={{ color: "#b91c1c", fontSize: "0.85rem" }}>
                  {errorIA}
                </p>
              )}

              {sugerenciaIA && (
                <div style={{ marginTop: "10px" }}>
                  <pre
                    style={{
                      whiteSpace: "pre-wrap",
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "10px",
                      fontSize: "0.84rem",
                      color: "#1e293b",
                    }}
                  >
                    {sugerenciaIA}
                  </pre>

                  <label
                    style={{
                      display: "block",
                      marginTop: "8px",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      color: "#0f172a",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={revisionHumanaIA}
                      onChange={(e) => setRevisionHumanaIA(e.target.checked)}
                    />{" "}
                    Confirmo revisión humana del resultado IA; la decisión final es responsabilidad exclusiva del evaluador.
                  </label>

                  <button
                    type="button"
                    className="btn-guardar"
                    style={{ marginTop: "8px" }}
                    disabled={!revisionHumanaIA}
                    onClick={handleAplicarSugerenciaIA}
                  >
                    Incorporar sugerencia revisada al informe
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleGuardar}>
            <div className="form-group">
              <label>Resultado de la Evaluación:</label>

              <select
                value={resultado}
                disabled={esJefatura}
                onChange={(e) => setResultado(e.target.value)}
                required
              >
                <option value="">-- Seleccione un resultado --</option>
                <option value="Apto">Apto</option>
                <option value="Apto con observaciones">
                  Apto con observaciones
                </option>
                <option value="No Apto">No Apto</option>
              </select>
            </div>

            <div className="form-group">
              <label>Observaciones / Informe detallado:</label>

              <textarea
                rows="8"
                disabled={esJefatura}
                placeholder={`Escriba aquí el análisis psicolaboral para ${datosCandidato.candidato}...`}
                value={informe}
                onChange={(e) => setInforme(e.target.value)}
                required
              ></textarea>
            </div>

            {errorGuardado && <p role="alert">{errorGuardado}</p>}

            {!esJefatura && (
              <button
                type="submit"
                className="btn-guardar"
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Guardar Evaluación"}
              </button>
            )}
          </form>

          {/* Bitácora de Trazabilidad y Seguimiento */}
          <div style={{ marginTop: "28px", borderTop: "1px solid #e2e8f0", paddingTop: "18px" }}>
            <h3>Bitácora de Trazabilidad</h3>

            {!esJefatura && (
              <form
                onSubmit={handleAgregarBitacora}
                style={{ display: "flex", gap: "8px", marginBottom: "14px" }}
              >
                <input
                  type="text"
                  placeholder="Registrar observación o avance en bitácora..."
                  value={notaBitacora}
                  onChange={(e) => setNotaBitacora(e.target.value)}
                  style={{ flex: 1, minWidth: 0, padding: "8px 10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
                <button
                  type="submit"
                  className="btn-guardar"
                  style={{ width: "auto", flexShrink: 0 }}
                  disabled={guardandoBitacora}
                >
                  {guardandoBitacora ? "..." : "Registrar"}
                </button>
              </form>
            )}

            {bitacora.length === 0 ? (
              <p style={{ color: "#64748b", fontSize: "0.88rem" }}>
                Sin movimientos registrados aún en la bitácora de esta solicitud.
              </p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
                {bitacora.map((item) => (
                  <li
                    key={item.id}
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      fontSize: "0.86rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", color: "#475569", marginBottom: "4px" }}>
                      <strong>{item.accion}</strong>
                      <span>
                        {new Date(item.created_at).toLocaleString("es-CL")} · {item.usuario}
                      </span>
                    </div>
                    <div style={{ color: "#0f172a" }}>{item.detalle}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default EvaluacionDetalle;