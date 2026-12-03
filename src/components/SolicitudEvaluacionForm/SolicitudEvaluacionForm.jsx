
import React, { useState } from "react";
import FormField from "./FormField";
import FileUploadField from "./FileUploadField";
import { FAMILIAS_DE_CARGO } from "../../constants/familiasDeCargo";
import { CARGOS_POR_FAMILIA } from "../../constants/nombresDelCargo";
import {
  validarFormulario,
  formularioTieneErrores,
} from "../../utils/validaciones";
import { crearSolicitud } from "../../services/solicitudesService";
import { enviarConfirmacionSolicitud } from "../../services/resendService";
import "./SolicitudEvaluacionForm.css";

const ESTADO_INICIAL = {
  nombreCandidato: "",
  email: "",
  familiaCargo: "",
  nombreCargo: "",
  cv: null,
};

function SolicitudEvaluacionForm() {
  const [datos, setDatos] = useState(ESTADO_INICIAL);
  const [errores, setErrores] = useState({});
  const [envioExitoso, setEnvioExitoso] = useState(false);
  const [codigoCreado, setCodigoCreado] = useState("");
  const [errorEnvio, setErrorEnvio] = useState("");
  const [avisoCorreo, setAvisoCorreo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(Date.now());

  function handleChange(e) {
    const { name, value } = e.target;

    setDatos((prev) => {
      const nuevosDatos = { ...prev, [name]: value };

      if (name === "familiaCargo") {
        nuevosDatos.nombreCargo = "";
      }

      return nuevosDatos;
    });

    setEnvioExitoso(false);
  }

  function handleFileChange(e) {
    const archivo = e.target.files[0] || null;
    setDatos((prev) => ({ ...prev, cv: archivo }));
    setEnvioExitoso(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorEnvio("");
    setAvisoCorreo("");

    const nuevosErrores = validarFormulario(datos);
    setErrores(nuevosErrores);

    if (formularioTieneErrores(nuevosErrores)) {
      setEnvioExitoso(false);
      return;
    }

    setEnviando(true);

    try {
      // Primero guardamos la solicitud y el CV en Supabase.
      const solicitud = await crearSolicitud(datos);

      setCodigoCreado(solicitud.id);
      setEnvioExitoso(true);

      // Intentamos enviar el correo sin afectar el registro guardado.
      try {
        await enviarConfirmacionSolicitud({
          email: datos.email,
          nombreCandidato: datos.nombreCandidato,
          numeroSolicitud: solicitud.id,
        });
      } catch (errorCorreo) {
        console.error("No se pudo enviar el correo:", errorCorreo);

        setAvisoCorreo(
          "La solicitud fue registrada, pero no se pudo enviar el correo de confirmación."
        );
      }

      // Limpiamos el formulario porque la solicitud ya fue registrada.
      setDatos(ESTADO_INICIAL);
      setErrores({});
      setFileInputKey(Date.now());
    } catch (error) {
      // Si falla el registro, conservamos los datos para reintentar.
      setEnvioExitoso(false);
      setErrorEnvio(error.message);
    } finally {
      setEnviando(false);
    }
  }

  // Calculamos las opciones dinámicas según la familia seleccionada.
  const opcionesCargoDinamicas =
    datos.familiaCargo && CARGOS_POR_FAMILIA[datos.familiaCargo]
      ? CARGOS_POR_FAMILIA[datos.familiaCargo]
      : [];

  return (
    <div className="solicitud-form-container">
      <form className="solicitud-form" onSubmit={handleSubmit} noValidate>
        <h1 className="solicitud-form__title">
          Solicitud de Evaluación Psicolaboral
        </h1>

        <p className="solicitud-form__subtitle">
          Complete la información del candidato para solicitar una evaluación.
        </p>

        <FormField
          label="Nombre del candidato"
          name="nombreCandidato"
          value={datos.nombreCandidato}
          onChange={handleChange}
          error={errores.nombreCandidato}
          placeholder="Ej: Juan Pérez"
        />

        <FormField
          label="Correo electrónico del candidato"
          name="email"
          type="email"
          value={datos.email}
          onChange={handleChange}
          error={errores.email}
          placeholder="Ej: juan@gmail.com"
        />

        <FormField
          label="Familia de cargo"
          name="familiaCargo"
          as="select"
          value={datos.familiaCargo}
          onChange={handleChange}
          error={errores.familiaCargo}
          options={FAMILIAS_DE_CARGO}
        />

        <FormField
          label="Nombre del cargo"
          name="nombreCargo"
          as="select"
          value={datos.nombreCargo}
          onChange={handleChange}
          error={errores.nombreCargo}
          options={opcionesCargoDinamicas}
          disabled={!datos.familiaCargo}
        />

        <FileUploadField
          key={fileInputKey}
          label="Curriculum Vitae"
          name="cv"
          file={datos.cv}
          onChange={handleFileChange}
          error={errores.cv}
        />

        <button
          type="submit"
          className="solicitud-form__submit"
          disabled={enviando}
        >
          {enviando ? "Enviando..." : "Solicitar evaluación"}
        </button>

        {errorEnvio && (
          <p role="alert" className="form-field__error">
            {errorEnvio}
          </p>
        )}

        {envioExitoso && (
          <p className="solicitud-form__success">
            ✅ La solicitud fue ingresada correctamente. N° {codigoCreado}
          </p>
        )}

        {avisoCorreo && (
          <p role="alert" className="form-field__error">
            {avisoCorreo}
          </p>
        )}
      </form>
    </div>
  );
}

export default SolicitudEvaluacionForm;
