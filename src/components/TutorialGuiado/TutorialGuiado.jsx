import React, { useEffect, useState } from "react";
import "./TutorialGuiado.css";

const PASOS_INTERNOS = [
  {
    titulo: "1. Navegación y roles internos",
    descripcion:
      "Bienvenido al entorno interno de Reclutamiento y Selección de AquaChile. Desde la barra superior puedes moverte entre las vistas operativas según tus permisos:",
    puntos: [
      {
        clave: "Analista de Reclutamiento:",
        detalle: "Publica ofertas, revisa postulaciones y crea solicitudes de evaluación.",
      },
      {
        clave: "Evaluador Psicolaboral:",
        detalle: "Gestiona estados, registra observaciones, informes y agenda entrevistas.",
      },
      {
        clave: "Jefatura:",
        detalle: "Supervisa indicadores, carga de trabajo y plazos en modo solo lectura.",
      },
    ],
  },
  {
    titulo: "2. Gestión de ofertas y carpetas privadas",
    descripcion:
      "En la pestaña Ofertas administras todo el ciclo de vacantes publicadas en el portal público:",
    puntos: [
      {
        clave: "Control de estados:",
        detalle: "Crea ofertas en Borrador, publícalas o ciérralas por falta de cupos.",
      },
      {
        clave: "Carpetas privadas en Storage:",
        detalle: "Cada postulación crea una carpeta única (Nombre_Apellido-xxxx) con acceso protegido por JWT.",
      },
    ],
  },
  {
    titulo: "3. Evaluación psicolaboral e IA de apoyo",
    descripcion:
      "En los tableros Todos, Pendientes, En Proceso y Completados das seguimiento a cada candidato:",
    puntos: [
      {
        clave: "Trazabilidad de estados:",
        detalle: "Avanza solicitudes desde Pendiente → En Proceso → Completada con observaciones persistentes.",
      },
      {
        clave: "Asistencia IA con revisión humana:",
        detalle: "Genera sugerencias orientativas sobre el CV; la decisión final siempre es del evaluador.",
      },
    ],
  },
  {
    titulo: "4. Agenda Google Calendar, Meet e indicadores",
    descripcion:
      "Coordina entrevistas y monitorea el cumplimiento de tiempos desde un solo lugar:",
    puntos: [
      {
        clave: "Calendario y Google Meet:",
        detalle: "Agenda o reprograma entrevistas generando enlace de reunión e invitaciones automáticas.",
      },
      {
        clave: "Indicadores en tiempo real:",
        detalle: "Consulta métricas por estado y carga de trabajo directamente en el Dashboard.",
      },
    ],
  },
];

const PASOS_PUBLICOS = [
  {
    titulo: "1. Portal de Ofertas Laborales",
    descripcion:
      "Explora las vacantes vigentes en AquaChile sin necesidad de crear una cuenta ni iniciar sesión:",
    puntos: [
      {
        clave: "Búsqueda y filtros:",
        detalle: "Filtra por cargo, familia o área, ubicación geográfica y modalidad (Presencial, Híbrida o Remota).",
      },
      {
        clave: "Detalle completo:",
        detalle: "Revisa requisitos, funciones, beneficios, vacantes y rango salarial antes de postular.",
      },
    ],
  },
  {
    titulo: "2. Postulación y carpeta privada automática",
    descripcion:
      "Al postular a una vacante, tus antecedentes quedan resguardados de forma confidencial:",
    puntos: [
      {
        clave: "Adjunto de CV:",
        detalle: "Sube tu currículum en formato PDF o Word (máximo 5 MB).",
      },
      {
        clave: "Contenedor único:",
        detalle: "El sistema genera automáticamente una carpeta privada accesible solo para evaluadores autorizados.",
      },
    ],
  },
  {
    titulo: "3. Solicitud Interna y Gestión",
    descripcion:
      "Además del portal público de postulantes, la barra superior da acceso a los flujos internos:",
    puntos: [
      {
        clave: "Solicitud Interna:",
        detalle: "Permite ingresar requerimientos directos de evaluación psicolaboral.",
      },
      {
        clave: "Gestión Interna:",
        detalle: "Acceso restringido con credenciales para analistas, evaluadores y jefatura.",
      },
    ],
  },
];

export default function TutorialGuiado({
  abierto,
  onCerrar,
  rolUsuario,
  modo = "interno",
}) {
  const [pasoActual, setPasoActual] = useState(0);

  const pasos = modo === "publico" ? PASOS_PUBLICOS : PASOS_INTERNOS;

  useEffect(() => {
    if (abierto) {
      setPasoActual(0);
    }
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return undefined;

    function manejarTeclado(e) {
      if (e.key === "Escape") {
        onCerrar();
      }
    }

    window.addEventListener("keydown", manejarTeclado);
    return () => window.removeEventListener("keydown", manejarTeclado);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const totalPasos = pasos.length;
  const info = pasos[pasoActual];
  const progreso = ((pasoActual + 1) / totalPasos) * 100;
  const esUltimo = pasoActual === totalPasos - 1;

  return (
    <div
      className="tutorial-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-titulo"
    >
      <div className="tutorial-modal">
        <div className="tutorial-header">
          <div>
            <span className="tutorial-badge">
              Guía rápida · Paso {pasoActual + 1} de {totalPasos}
            </span>
            <h2 id="tutorial-titulo">{info.titulo}</h2>
          </div>

          <button
            type="button"
            className="tutorial-close"
            aria-label="Cerrar guía"
            onClick={onCerrar}
          >
            ✕
          </button>
        </div>

        <div className="tutorial-progress-bar">
          <div
            className="tutorial-progress-fill"
            style={{ width: `${progreso}%` }}
          />
        </div>

        <div className="tutorial-body">
          <div className="tutorial-rol-info">
            {modo === "publico" ? (
              <>
                Vista activa: <strong>Portal Público (Postulantes y Visitantes)</strong>
              </>
            ) : (
              <>
                Sesión activa como: <strong>{rolUsuario || "Evaluador"}</strong> · Puedes volver a abrir esta guía cuando quieras desde la barra superior.
              </>
            )}
          </div>

          <p className="tutorial-descripcion">{info.descripcion}</p>

          <ul className="tutorial-lista">
            {info.puntos.map((item, index) => (
              <li key={index}>
                <strong>{item.clave}</strong> {item.detalle}
              </li>
            ))}
          </ul>
        </div>

        <div className="tutorial-footer">
          <div className="tutorial-dots" aria-hidden="true">
            {pasos.map((_, idx) => (
              <span
                key={idx}
                className={`tutorial-dot ${
                  idx === pasoActual ? "tutorial-dot--activo" : ""
                }`}
              />
            ))}
          </div>

          <div className="tutorial-actions">
            <button
              type="button"
              className="btn-tutorial-saltar"
              onClick={onCerrar}
            >
              Saltar tutorial
            </button>

            {pasoActual > 0 && (
              <button
                type="button"
                className="btn-tutorial-secundario"
                onClick={() => setPasoActual((prev) => prev - 1)}
              >
                Anterior
              </button>
            )}

            {esUltimo ? (
              <button
                type="button"
                className="btn-tutorial-primario"
                onClick={onCerrar}
              >
                Finalizar
              </button>
            ) : (
              <button
                type="button"
                className="btn-tutorial-primario"
                onClick={() => setPasoActual((prev) => prev + 1)}
              >
                Siguiente
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}