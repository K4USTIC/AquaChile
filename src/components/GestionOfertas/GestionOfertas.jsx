import React, { useEffect, useState } from "react";
import {
  obtenerOfertasInternas,
  crearNuevaOferta,
  actualizarOfertaExistente,
  obtenerPostulacionesInternas,
  obtenerEnlaceDescargaCV,
} from "../../services/ofertasService";
import "./GestionOfertas.css";

const ESTADO_INICIAL_FORM = {
  id: null,
  titulo: "",
  familia: "Operaciones",
  ubicacion: "Puerto Montt, Los Lagos",
  modalidad: "Presencial",
  vacantes: 1,
  remuneracion: "$1.000.000 - $1.300.000",
  descripcion: "",
  requisitos: "",
  funciones: "",
  beneficios: "",
};

export default function GestionOfertas() {
  const [ofertas, setOfertas] = useState([]);
  const [postulaciones, setPostulaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [form, setForm] = useState(ESTADO_INICIAL_FORM);
  const [guardando, setGuardando] = useState(false);

  async function cargarDatos() {
    setCargando(true);
    setError("");
    try {
      const [listaOfertas, listaPostulaciones] = await Promise.all([
        obtenerOfertasInternas(),
        obtenerPostulacionesInternas(),
      ]);
      setOfertas(listaOfertas);
      setPostulaciones(listaPostulaciones);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  function abrirNuevaOferta() {
    setForm(ESTADO_INICIAL_FORM);
    setError("");
    setMensaje("");
    setMostrarFormulario((prev) => !prev);
  }

  function abrirEditarOferta(oferta) {
    setForm({
      id: oferta.id,
      titulo: oferta.titulo || "",
      familia: oferta.familia || "Operaciones",
      ubicacion: oferta.ubicacion || "",
      modalidad: oferta.modalidad || "Presencial",
      vacantes: oferta.vacantes || 1,
      remuneracion: oferta.remuneracion || "",
      descripcion: oferta.descripcion || "",
      requisitos: Array.isArray(oferta.requisitos) ? oferta.requisitos.join("\n") : "",
      funciones: Array.isArray(oferta.funciones) ? oferta.funciones.join("\n") : "",
      beneficios: Array.isArray(oferta.beneficios) ? oferta.beneficios.join("\n") : "",
    });
    setMostrarFormulario(true);
    setError("");
    setMensaje("");
  }

  async function guardarOferta(estadoDestino) {
    setError("");
    setMensaje("");
    if (!form.titulo.trim() || !form.ubicacion.trim()) {
      setError("El título del cargo y la ubicación son obligatorios.");
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        ...form,
        vacantes: Number(form.vacantes) || 1,
        estado: estadoDestino,
      };

      if (form.id) {
        await actualizarOfertaExistente(form.id, payload);
        setMensaje(`Oferta "${form.titulo}" actualizada correctamente.`);
      } else {
        await crearNuevaOferta(payload);
        setMensaje(`Oferta "${form.titulo}" creada como ${estadoDestino}.`);
      }

      setMostrarFormulario(false);
      setForm(ESTADO_INICIAL_FORM);
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstadoOferta(oferta, nuevoEstado) {
    setError("");
    setMensaje("");
    try {
      await actualizarOfertaExistente(oferta.id, { estado: nuevoEstado });
      setMensaje(`Estado de "${oferta.titulo}" actualizado a ${nuevoEstado}.`);
      await cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  }

  async function descargarCV(cvPath) {
    try {
      const url = await obtenerEnlaceDescargaCV(cvPath);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="gestion-ofertas">
      <div className="gestion-ofertas__header">
        <h2>Gestión de ofertas</h2>
        <button
          type="button"
          className="btn-primario-aqua"
          onClick={abrirNuevaOferta}
        >
          {mostrarFormulario ? "Cancelar" : "+ Nueva oferta"}
        </button>
      </div>

      {error && <div className="alerta-error">{error}</div>}
      {mensaje && <div className="alerta-exito" style={{ marginBottom: "16px" }}>{mensaje}</div>}

      {mostrarFormulario && (
        <div className="gestion-form-card">
          <div className="gestion-form-grid">
            <div className="postulacion-field">
              <label htmlFor="titulo_cargo">Título del cargo</label>
              <input
                id="titulo_cargo"
                type="text"
                className="portal-ofertas__input"
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              />
            </div>

            <div className="postulacion-field">
              <label htmlFor="familia_cargo">Familia / Área</label>
              <select
                id="familia_cargo"
                className="portal-ofertas__select"
                value={form.familia}
                onChange={(e) => setForm({ ...form, familia: e.target.value })}
              >
                <option value="Calidad">Calidad</option>
                <option value="Comercial">Comercial</option>
                <option value="Operaciones">Operaciones</option>
                <option value="Finanzas">Finanzas</option>
                <option value="Recursos Humanos">Recursos Humanos</option>
                <option value="Tecnología">Tecnología</option>
              </select>
            </div>

            <div className="postulacion-field">
              <label htmlFor="vacantes_cargo">Vacantes</label>
              <input
                id="vacantes_cargo"
                type="number"
                min="1"
                className="portal-ofertas__input"
                value={form.vacantes}
                onChange={(e) => setForm({ ...form, vacantes: e.target.value })}
              />
            </div>

            <div className="postulacion-field">
              <label htmlFor="ubicacion_cargo">Ubicación</label>
              <input
                id="ubicacion_cargo"
                type="text"
                className="portal-ofertas__input"
                value={form.ubicacion}
                onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
              />
            </div>

            <div className="postulacion-field">
              <label htmlFor="modalidad_cargo">Modalidad</label>
              <select
                id="modalidad_cargo"
                className="portal-ofertas__select"
                value={form.modalidad}
                onChange={(e) => setForm({ ...form, modalidad: e.target.value })}
              >
                <option value="Presencial">Presencial</option>
                <option value="Híbrida">Híbrida</option>
                <option value="Remota">Remota</option>
              </select>
            </div>

            <div className="postulacion-field">
              <label htmlFor="remuneracion_cargo">Rango salarial</label>
              <input
                id="remuneracion_cargo"
                type="text"
                className="portal-ofertas__input"
                value={form.remuneracion}
                onChange={(e) => setForm({ ...form, remuneracion: e.target.value })}
              />
            </div>
          </div>

          <div className="gestion-form-grid">
            <div className="postulacion-field">
              <label htmlFor="requisitos_cargo">Requisitos (uno por línea)</label>
              <textarea
                id="requisitos_cargo"
                rows="3"
                className="portal-ofertas__input"
                value={form.requisitos}
                onChange={(e) => setForm({ ...form, requisitos: e.target.value })}
              />
            </div>

            <div className="postulacion-field">
              <label htmlFor="funciones_cargo">Funciones (una por línea)</label>
              <textarea
                id="funciones_cargo"
                rows="3"
                className="portal-ofertas__input"
                value={form.funciones}
                onChange={(e) => setForm({ ...form, funciones: e.target.value })}
              />
            </div>

            <div className="postulacion-field">
              <label htmlFor="beneficios_cargo">Beneficios (uno por línea)</label>
              <textarea
                id="beneficios_cargo"
                rows="3"
                className="portal-ofertas__input"
                value={form.beneficios}
                onChange={(e) => setForm({ ...form, beneficios: e.target.value })}
              />
            </div>
          </div>

          <div className="gestion-form-actions">
            <button
              type="button"
              className="btn-secundario-aqua"
              style={{ marginBottom: 0 }}
              disabled={guardando}
              onClick={() => guardarOferta("Borrador")}
            >
              Guardar como borrador
            </button>

            <button
              type="button"
              className="btn-primario-aqua"
              disabled={guardando}
              onClick={() => guardarOferta("Publicada")}
            >
              Publicar oferta
            </button>
          </div>
        </div>
      )}

      <div className="tabla-aqua-wrapper">
        <table className="tabla-aqua">
          <thead>
            <tr>
              <th>Cargo</th>
              <th>Ubicación</th>
              <th>Vacantes</th>
              <th>Postulaciones</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr>
                <td colSpan="6">Cargando ofertas...</td>
              </tr>
            ) : (
              ofertas.map((oferta) => (
                <tr key={oferta.id}>
                  <td>{oferta.titulo}</td>
                  <td>{oferta.ubicacion}</td>
                  <td>{oferta.vacantes}</td>
                  <td>{oferta.total_postulaciones ?? 0}</td>
                  <td>
                    <span
                      className={`badge-estado badge-estado--${oferta.estado.toLowerCase()}`}
                    >
                      {oferta.estado}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="accion-link"
                      onClick={() => abrirEditarOferta(oferta)}
                    >
                      Editar
                    </button>

                    {oferta.estado === "Publicada" && (
                      <>
                        <button
                          type="button"
                          className="accion-link"
                          onClick={() => cambiarEstadoOferta(oferta, "Borrador")}
                        >
                          Despublicar
                        </button>
                        <button
                          type="button"
                          className="accion-link accion-link--peligro"
                          onClick={() => cambiarEstadoOferta(oferta, "Cerrada")}
                        >
                          Cerrar
                        </button>
                      </>
                    )}

                    {oferta.estado === "Borrador" && (
                      <button
                        type="button"
                        className="accion-link"
                        onClick={() => cambiarEstadoOferta(oferta, "Publicada")}
                      >
                        Publicar
                      </button>
                    )}

                    {oferta.estado === "Cerrada" && (
                      <button
                        type="button"
                        className="accion-link"
                        onClick={() => cambiarEstadoOferta(oferta, "Borrador")}
                      >
                        Reabrir como borrador
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h3>Postulaciones recibidas y carpetas privadas (Storage)</h3>
      <div className="tabla-aqua-wrapper">
        <table className="tabla-aqua">
          <thead>
            <tr>
              <th>Postulante</th>
              <th>Oferta</th>
              <th>Fecha</th>
              <th>Carpeta privada</th>
              <th>Archivo CV</th>
            </tr>
          </thead>
          <tbody>
            {postulaciones.length === 0 ? (
              <tr>
                <td colSpan="5">Aún no hay postulaciones registradas.</td>
              </tr>
            ) : (
              postulaciones.map((post) => (
                <tr key={post.id}>
                  <td>
                    <div>{post.nombre_completo}</div>
                    <small style={{ color: "#94a3b8" }}>{post.correo}</small>
                  </td>
                  <td>{post.ofertas?.titulo || post.oferta_id}</td>
                  <td>{post.fecha_postulacion}</td>
                  <td>
                    <span className="carpeta-code">/{post.carpeta_privada}/</span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="accion-link"
                      onClick={() => descargarCV(post.cv_path)}
                    >
                      Descargar CV privado
                    </button>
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
