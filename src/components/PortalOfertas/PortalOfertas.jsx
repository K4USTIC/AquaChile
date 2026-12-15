import React, { useEffect, useState } from "react";
import {
  obtenerOfertasPublicas,
  enviarPostulacionPublica,
} from "../../services/ofertasService";
import "./PortalOfertas.css";

function archivoABase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No se pudo leer el archivo adjunto."));
    reader.readAsDataURL(file);
  });
}

export default function PortalOfertas() {
  const [ofertas, setOfertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  // Filtros
  const [busqueda, setBusqueda] = useState("");
  const [familia, setFamilia] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [modalidad, setModalidad] = useState("");

  // Navegación interna de vista pública: "lista" | "detalle" | "postular"
  const [vista, setVista] = useState("lista");
  const [ofertaSeleccionada, setOfertaSeleccionada] = useState(null);

  // Formulario de postulación
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [archivoCV, setArchivoCV] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [errorForm, setErrorForm] = useState("");
  const [confirmacion, setConfirmacion] = useState(null);

  async function cargarOfertas() {
    setCargando(true);
    setError("");
    try {
      const data = await obtenerOfertasPublicas({
        q: busqueda,
        familia,
        ubicacion,
        modalidad,
      });
      setOfertas(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarOfertas();
  }, [busqueda, familia, ubicacion, modalidad]);

  function abrirDetalle(oferta) {
    setOfertaSeleccionada(oferta);
    setConfirmacion(null);
    setErrorForm("");
    setVista("detalle");
  }

  function abrirFormularioPostulacion() {
    setNombreCompleto("");
    setCorreo("");
    setTelefono("");
    setArchivoCV(null);
    setErrorForm("");
    setConfirmacion(null);
    setVista("postular");
  }

  function manejarCambioArchivo(e) {
    const file = e.target.files?.[0];
    setErrorForm("");
    if (!file) {
      setArchivoCV(null);
      return;
    }
    const tiposPermitidos = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!tiposPermitidos.includes(file.type)) {
      setErrorForm("Formato inválido. Adjunta un archivo PDF o Word (.doc, .docx).");
      e.target.value = "";
      setArchivoCV(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorForm("El archivo supera el límite máximo de 5 MB.");
      e.target.value = "";
      setArchivoCV(null);
      return;
    }
    setArchivoCV(file);
  }

  async function manejarEnvioPostulacion(e) {
    e.preventDefault();
    setErrorForm("");

    if (!nombreCompleto.trim() || !correo.trim() || !telefono.trim()) {
      setErrorForm("Completa todos los campos obligatorios antes de enviar.");
      return;
    }
    if (!archivoCV) {
      setErrorForm("Debes adjuntar tu CV en formato PDF o Word (máx. 5 MB).");
      return;
    }

    setEnviando(true);
    try {
      const cvBase64 = await archivoABase64(archivoCV);
      const respuesta = await enviarPostulacionPublica(ofertaSeleccionada.id, {
        nombre_completo: nombreCompleto.trim(),
        correo: correo.trim(),
        telefono: telefono.trim(),
        cv_nombre: archivoCV.name,
        cv_tipo: archivoCV.type,
        cv_base64: cvBase64,
      });
      setConfirmacion(respuesta);
    } catch (err) {
      setErrorForm(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="portal-ofertas">
      <div className="portal-ofertas__banner">
        Portal público de oportunidades laborales · AquaChile. Postula sin necesidad de crear cuenta; tus antecedentes se almacenan en una carpeta privada segura.
      </div>

      {vista === "lista" && (
        <>
          <div className="portal-ofertas__filtros">
            <input
              type="text"
              className="portal-ofertas__input"
              placeholder="Buscar por cargo, área o ciudad"
              aria-label="Buscar por cargo, área o ciudad"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            <select
              className="portal-ofertas__select"
              aria-label="Familia"
              value={familia}
              onChange={(e) => setFamilia(e.target.value)}
            >
              <option value="">Familia</option>
              <option value="Calidad">Calidad</option>
              <option value="Comercial">Comercial</option>
              <option value="Operaciones">Operaciones</option>
              <option value="Finanzas">Finanzas</option>
              <option value="Recursos Humanos">Recursos Humanos</option>
              <option value="Tecnología">Tecnología</option>
            </select>

            <select
              className="portal-ofertas__select"
              aria-label="Ubicación"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
            >
              <option value="">Ubicación</option>
              <option value="Calbuco, Los Lagos">Calbuco, Los Lagos</option>
              <option value="Santiago, RM">Santiago, RM</option>
              <option value="Puerto Montt, Los Lagos">Puerto Montt, Los Lagos</option>
              <option value="Chonchi, Los Lagos">Chonchi, Los Lagos</option>
            </select>

            <select
              className="portal-ofertas__select"
              aria-label="Modalidad"
              value={modalidad}
              onChange={(e) => setModalidad(e.target.value)}
            >
              <option value="">Modalidad</option>
              <option value="Presencial">Presencial</option>
              <option value="Híbrida">Híbrida</option>
              <option value="Remota">Remota</option>
            </select>
          </div>

          {error && <div className="alerta-error">{error}</div>}

          <p className="portal-ofertas__contador">
            {cargando
              ? "Cargando ofertas disponibles..."
              : `${ofertas.length} oferta(s) publicada(s)`}
          </p>

          <div className="portal-ofertas__lista">
            {!cargando && ofertas.length === 0 && (
              <p>No se encontraron ofertas publicadas con los filtros seleccionados.</p>
            )}

            {ofertas.map((oferta) => (
              <article key={oferta.id} className="oferta-card">
                <div>
                  <h2 className="oferta-card__titulo">{oferta.titulo}</h2>
                  <div className="oferta-card__tags">
                    <span className="oferta-tag">{oferta.familia}</span>
                    <span className="oferta-tag">{oferta.ubicacion}</span>
                    <span className="oferta-tag">{oferta.modalidad}</span>
                    <span className="oferta-tag">{oferta.vacantes} vacante(s)</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primario-aqua"
                  onClick={() => abrirDetalle(oferta)}
                >
                  Ver detalle
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      {vista === "detalle" && ofertaSeleccionada && (
        <div>
          <button
            type="button"
            className="btn-secundario-aqua"
            onClick={() => setVista("lista")}
          >
            ← Volver
          </button>

          <div className="oferta-detalle-box">
            <h2>{ofertaSeleccionada.titulo}</h2>

            <div className="oferta-card__tags" style={{ marginBottom: "12px" }}>
              <span className="oferta-tag">{ofertaSeleccionada.familia}</span>
              <span className="oferta-tag">{ofertaSeleccionada.ubicacion}</span>
              <span className="oferta-tag">{ofertaSeleccionada.modalidad}</span>
              <span className="oferta-tag">
                Remuneración: {ofertaSeleccionada.remuneracion}
              </span>
            </div>

            <p style={{ color: "#94a3b8", fontSize: "0.9rem" }}>
              Publicada: {ofertaSeleccionada.fecha_publicacion} · Postula hasta el{" "}
              {ofertaSeleccionada.fecha_cierre} · {ofertaSeleccionada.vacantes}{" "}
              vacante(s)
            </p>

            {ofertaSeleccionada.descripcion && (
              <p style={{ marginTop: "12px", lineHeight: 1.5 }}>
                {ofertaSeleccionada.descripcion}
              </p>
            )}

            {ofertaSeleccionada.requisitos?.length > 0 && (
              <>
                <h3>Requisitos</h3>
                <ul>
                  {ofertaSeleccionada.requisitos.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </>
            )}

            {ofertaSeleccionada.funciones?.length > 0 && (
              <>
                <h3>Funciones</h3>
                <ul>
                  {ofertaSeleccionada.funciones.map((fun, idx) => (
                    <li key={idx}>{fun}</li>
                  ))}
                </ul>
              </>
            )}

            {ofertaSeleccionada.beneficios?.length > 0 && (
              <>
                <h3>Beneficios</h3>
                <ul>
                  {ofertaSeleccionada.beneficios.map((ben, idx) => (
                    <li key={idx}>{ben}</li>
                  ))}
                </ul>
              </>
            )}

            <div style={{ marginTop: "22px" }}>
              <button
                type="button"
                className="btn-primario-aqua"
                onClick={abrirFormularioPostulacion}
              >
                Postular
              </button>
            </div>
          </div>
        </div>
      )}

      {vista === "postular" && ofertaSeleccionada && (
        <div>
          <button
            type="button"
            className="btn-secundario-aqua"
            onClick={() => setVista("detalle")}
          >
            ← Volver al detalle
          </button>

          <div className="oferta-detalle-box">
            <h2>Postular a: {ofertaSeleccionada.titulo}</h2>

            {errorForm && <div className="alerta-error">{errorForm}</div>}

            {confirmacion ? (
              <div className="alerta-exito">
                <strong>¡Postulación enviada correctamente!</strong>
                <p style={{ margin: "8px 0 4px" }}>
                  Se creó automáticamente tu carpeta privada:{" "}
                  <code>{confirmacion.data?.carpeta_privada}</code>
                </p>
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  {confirmacion.notificacion?.enviado
                    ? "Hemos enviado un correo de confirmación a tu dirección registrada."
                    : "Tus antecedentes quedaron respaldados en nuestro sistema de selección."}
                </p>
              </div>
            ) : (
              <form onSubmit={manejarEnvioPostulacion} noValidate>
                <div className="postulacion-field">
                  <label htmlFor="nombre_completo">Nombre completo</label>
                  <input
                    id="nombre_completo"
                    type="text"
                    className="portal-ofertas__input"
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    required
                  />
                </div>

                <div className="postulacion-grid">
                  <div className="postulacion-field">
                    <label htmlFor="correo_postulante">Correo electrónico</label>
                    <input
                      id="correo_postulante"
                      type="email"
                      className="portal-ofertas__input"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      required
                    />
                  </div>

                  <div className="postulacion-field">
                    <label htmlFor="telefono_postulante">Teléfono</label>
                    <input
                      id="telefono_postulante"
                      type="tel"
                      className="portal-ofertas__input"
                      placeholder="+56 9 1234 5678"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="postulacion-field">
                  <label htmlFor="cv_archivo">CV (PDF o Word, máx. 5 MB)</label>
                  <input
                    id="cv_archivo"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={manejarCambioArchivo}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primario-aqua"
                  disabled={enviando}
                >
                  {enviando ? "Enviando y creando carpeta..." : "Enviar postulación"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
