// src/components/Dashboard/GraficoResultados.jsx
// Gráfico de dona (SVG puro, sin librerías) con el resultado de las evaluaciones.
// Los porcentajes se calculan sobre las evaluaciones ya completadas; las solicitudes
// sin evaluar se muestran aparte como avance del proceso.
import React from "react";
import "./GraficoResultados.css";

export const CATEGORIAS = [
  { clave: "Apto", etiqueta: "Apto", color: "#2e7d32" },
  { clave: "Apto con observaciones", etiqueta: "Apto con observaciones", color: "#f9a825" },
  { clave: "No Apto", etiqueta: "No apto", color: "#c62828" },
];

export function calcularResultados(solicitudes = []) {
  const conteo = Object.fromEntries(CATEGORIAS.map((c) => [c.clave, 0]));
  let sinEvaluar = 0;

  solicitudes.forEach((s) => {
    const resultado = s.evaluacion?.resultado;
    if (resultado && resultado in conteo) conteo[resultado] += 1;
    else sinEvaluar += 1;
  });

  const evaluadas = CATEGORIAS.reduce((suma, c) => suma + conteo[c.clave], 0);
  const porcentaje = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0);

  return {
    total: solicitudes.length,
    evaluadas,
    sinEvaluar,
    porcentajeEvaluado: porcentaje(evaluadas, solicitudes.length),
    categorias: CATEGORIAS.map((c) => ({
      ...c,
      cantidad: conteo[c.clave],
      porcentaje: porcentaje(conteo[c.clave], evaluadas),
    })),
  };
}

const RADIO = 70;
const GROSOR = 26;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

function GraficoResultados({ solicitudes }) {
  const r = calcularResultados(solicitudes);

  // Cada porción de la dona es un círculo con trazo discontinuo, desplazado según lo ya dibujado
  let acumulado = 0;
  const porciones = r.categorias
    .filter((c) => c.cantidad > 0)
    .map((c) => {
      const largo = (c.cantidad / r.evaluadas) * CIRCUNFERENCIA;
      const porcion = { ...c, largo, desfase: -acumulado };
      acumulado += largo;
      return porcion;
    });

  return (
    <section className="grafico-resultados" aria-label="Resultados de las evaluaciones">
      <div className="grafico-encabezado">
        <h2>Resultados de evaluación</h2>
        <p>Porcentaje de candidatos aptos y no aptos entre las evaluaciones completadas</p>
      </div>

      {r.evaluadas === 0 ? (
        <p className="grafico-vacio">Aún no hay evaluaciones completadas para mostrar.</p>
      ) : (
        <div className="grafico-contenido">
          <div className="grafico-dona">
            <svg
              viewBox="0 0 200 200"
              role="img"
              aria-label={`Resultados: ${r.categorias
                .map((c) => `${c.etiqueta} ${c.porcentaje}%`)
                .join(", ")}`}
            >
              <circle cx="100" cy="100" r={RADIO} fill="none" stroke="#eef1f5" strokeWidth={GROSOR} />
              <g transform="rotate(-90 100 100)">
                {porciones.map((p) => (
                  <circle
                    key={p.clave}
                    cx="100"
                    cy="100"
                    r={RADIO}
                    fill="none"
                    stroke={p.color}
                    strokeWidth={GROSOR}
                    strokeDasharray={`${p.largo} ${CIRCUNFERENCIA - p.largo}`}
                    strokeDashoffset={p.desfase}
                  />
                ))}
              </g>
              <text x="100" y="98" textAnchor="middle" className="dona-numero">
                {r.evaluadas}
              </text>
              <text x="100" y="118" textAnchor="middle" className="dona-texto">
                {r.evaluadas === 1 ? "evaluado" : "evaluados"}
              </text>
            </svg>
          </div>

          <div className="grafico-detalle">
            <ul className="grafico-leyenda">
              {r.categorias.map((c) => (
                <li key={c.clave}>
                  <span className="leyenda-color" style={{ background: c.color }} aria-hidden="true" />
                  <span className="leyenda-etiqueta">{c.etiqueta}</span>
                  <span className="leyenda-cantidad">{c.cantidad}</span>
                  <strong className="leyenda-porcentaje">{c.porcentaje}%</strong>
                </li>
              ))}
            </ul>

            <div className="grafico-avance">
              <div className="avance-texto">
                <span>Avance de evaluaciones</span>
                <strong>
                  {r.evaluadas} de {r.total} ({r.porcentajeEvaluado}%)
                </strong>
              </div>
              <div
                className="avance-barra"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={r.porcentajeEvaluado}
                aria-label="Avance de evaluaciones"
              >
                <div className="avance-relleno" style={{ width: `${r.porcentajeEvaluado}%` }} />
              </div>
              <small>{r.sinEvaluar} solicitud(es) aún sin evaluar</small>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default GraficoResultados;
