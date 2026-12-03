
const MODELO_GEMINI = "gemini-3.8-flash";
const URL_GEMINI =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

const ESQUEMA_RESPUESTA = {
  type: "object",
  properties: {
    preguntas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          tipo: {
            type: "string",
            enum: ["Tecnica", "Conductual"],
          },
          pregunta: { type: "string" },
          justificacion: { type: "string" },
          competencias: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "tipo",
          "pregunta",
          "justificacion",
          "competencias",
        ],
      },
    },
    competenciasGenerales: {
      type: "array",
      items: { type: "string" },
    },
    advertencia: { type: "string" },
  },
  required: [
    "preguntas",
    "competenciasGenerales",
    "advertencia",
  ],
};

async function generarPreguntasEntrevista({
  familiaCargo,
  cargo,
  textoCV,
}) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    const error = new Error(
      "La API Key de Gemini no está configurada."
    );
    error.status = 500;
    throw error;
  }

  if (!familiaCargo || !cargo || !textoCV) {
    const error = new Error(
      "Faltan datos para generar las preguntas."
    );
    error.status = 400;
    throw error;
  }

  const instrucciones = `
Actúa como asistente especializado en entrevistas laborales.

Analiza el siguiente currículum ficticio teniendo en cuenta
la familia de cargo y el puesto al que postula.

Familia de cargo: ${familiaCargo}
Cargo: ${cargo}

Contenido del currículum:
${textoCV}

Genera entre 6 y 8 preguntas:
- Preguntas técnicas relacionadas con el cargo.
- Preguntas conductuales relacionadas con experiencias y competencias.
- Cada pregunta debe incluir una justificación.
- Indica las competencias que permite evaluar.
- No inventes experiencias ni conocimientos que no aparezcan
  en el currículum.
- Si falta información, formula preguntas para aclararla.
- No evalúes características personales sensibles.
- No entregues puntajes de contratación ni recomendaciones
  automáticas de selección o rechazo.
- La respuesta debe estar completamente en español.
- Indica que las preguntas son sugerencias que debe revisar
  el entrevistador.

Devuelve únicamente la estructura JSON solicitada.
`;

  let respuesta;

  try {
    respuesta = await fetch(URL_GEMINI, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        model: MODELO_GEMINI,
        input: instrucciones,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: ESQUEMA_RESPUESTA,
        },
      }),
      signal: AbortSignal.timeout(60000),
    });
  } catch (error) {
    const errorConexion = new Error(
      "No se pudo establecer conexión con Gemini."
    );
    errorConexion.status = 502;
    throw errorConexion;
  }

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    console.error(
      "Error de Gemini:",
      resultado.error?.message || respuesta.status
    );

    const errorGemini = new Error(
      "Gemini no pudo procesar la solicitud."
    );
    errorGemini.status = 502;
    throw errorGemini;
  }

  const pasoSalida = resultado.steps?.find(
    (paso) => paso.type === "model_output"
  );

  const textoRespuesta = pasoSalida?.content
    ?.filter((parte) => parte.type === "text")
    .map((parte) => parte.text)
    .join("");

  if (!textoRespuesta) {
    const errorRespuesta = new Error(
      "Gemini no devolvió una respuesta válida."
    );
    errorRespuesta.status = 502;
    throw errorRespuesta;
  }

  try {
    return JSON.parse(textoRespuesta);
  } catch {
    const errorFormato = new Error(
      "No se pudo interpretar la respuesta de Gemini."
    );
    errorFormato.status = 502;
    throw errorFormato;
  }
}

module.exports = {
  generarPreguntasEntrevista,
};
