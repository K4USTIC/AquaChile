
// src/services/solicitudesService.js
// Toda la comunicación con Supabase vive aquí. Los componentes NO conocen Supabase:
// solo llaman a estas funciones. Así es fácil de testear y de cambiar.
import { supabase } from "../lib/supabaseClient";

const TABLA_SOLICITUDES = "solicitudes";
const TABLA_EVALUACIONES = "evaluaciones";
const BUCKET_CVS = "cvs";
const SEGUNDOS_URL_CV = 60; // la URL para descargar un CV caduca a los 60 segundos

export const MENSAJE_SIN_CONFIGURAR =
  "Supabase no está configurado. Revisa REACT_APP_SUPABASE_URL y REACT_APP_SUPABASE_ANON_KEY en el archivo .env.";

const MIME_INFORME = "text/plain";
const NOMBRE_INFORME = "informe_psicolaboral.txt";
const TAMANO_MAX_TRANSCRIPCION = 5 * 1024 * 1024; // 5 MB, igual que el bucket
const TIPOS_TRANSCRIPCION = ["text/plain", "application/pdf"];

// Carpeta del postulante en Storage. Las solicitudes nuevas la guardan en carpeta_path;
// las antiguas la deducen de la ruta del CV ("Juan_Perez-k3j9/cv.pdf" -> "Juan_Perez-k3j9").
export function carpetaDeFila(fila) {
  if (fila.carpeta_path) return fila.carpeta_path;
  if (fila.cv_path && fila.cv_path.includes("/")) {
    return fila.cv_path.slice(0, fila.cv_path.lastIndexOf("/"));
  }
  return null;
}

// Texto del informe psicolaboral que se guarda como archivo dentro de la carpeta del postulante.
export function construirTextoInforme({ id, candidato, cargo, resultado, informe, fecha }) {
  return [
    "INFORME PSICOLABORAL - AQUACHILE",
    "================================",
    `Solicitud: ${id}`,
    `Candidato: ${candidato}`,
    `Cargo: ${cargo}`,
    `Resultado: ${resultado}`,
    `Fecha de evaluación: ${fecha}`,
    "",
    "Informe:",
    informe,
    "",
  ].join("\n");
}

// La base guarda snake_case (familia_cargo); la app usa camelCase (familiaCargo).
export function mapearSolicitud(fila) {
  // Al pedir "evaluaciones(...)" junto a la solicitud, Supabase la devuelve como objeto o como arreglo
  const evaluacion = Array.isArray(fila.evaluaciones)
    ? fila.evaluaciones[0]
    : fila.evaluaciones;

  return {
    id: fila.id,
    candidato: fila.candidato,
    email: fila.email ?? null,
    familiaCargo: fila.familia_cargo,
    cargo: fila.cargo,
    fechaSolicitud: fila.fecha_solicitud,
    estado: fila.estado,
    cvPath: fila.cv_path ?? null,
    carpetaPath: carpetaDeFila(fila),
    evaluacion: evaluacion
      ? {
          resultado: evaluacion.resultado,
          informe: evaluacion.informe,
        }
      : null,
  };
}

// "Currículum Juan Pérez.pdf" -> "Curriculum_Juan_Perez.pdf" (Storage no acepta tildes ni espacios en rutas)
export function nombreArchivoSeguro(nombre) {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_");
}

// Cada postulación tiene su propia carpeta en Storage: "Juan_Perez-k3j9x2a1/". El nombre del postulante
// la hace fácil de reconocer y el código aleatorio evita que dos personas con el mismo nombre se mezclen.
// En Supabase una carpeta existe en cuanto se sube un archivo con esa ruta, así que se crea sola.
export function nombreCarpetaPostulante(nombreCandidato) {
  const nombre = nombreArchivoSeguro(String(nombreCandidato || "").trim().replace(/\s+/g, " "))
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  const codigo = `${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`;
  return `${nombre || "postulante"}-${codigo}`;
}

// Fábrica: recibe el cliente de Supabase. En la app se usa el real; en los tests, uno falso.
export function createSolicitudesService(client) {
  function db() {
    if (!client) throw new Error(MENSAJE_SIN_CONFIGURAR);
    return client;
  }

  return {
    async listarSolicitudes() {
      const { data, error } = await db()
        .from(TABLA_SOLICITUDES)
        .select("*, evaluaciones(resultado, informe)")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

      if (error) {
        throw new Error(`No se pudieron cargar las solicitudes: ${error.message}`);
      }

      return data.map(mapearSolicitud);
    },

    // Devuelve la solicitud (con su evaluación si ya existe) o null si el ID no existe
    async obtenerSolicitud(id) {
      const { data, error } = await db()
        .from(TABLA_SOLICITUDES)
        .select("*, evaluaciones(resultado, informe)")
        .eq("id", id)
        .maybeSingle();

      if (error) {
        throw new Error(`No se pudo cargar la solicitud: ${error.message}`);
      }

      return data ? mapearSolicitud(data) : null;
    },

    // Sube el CV al Storage y luego inserta la fila. Si el insert falla, borra el CV subido.
    async crearSolicitud({
      nombreCandidato,
      email,
      familiaCargo,
      nombreCargo,
      cv,
    }) {
      const cliente = db();
      let cvPath = null;
      // La carpeta se asigna siempre (haya o no CV) y queda guardada en la solicitud:
      // ahí irán después el CV, el informe psicolaboral y la transcripción.
      const carpetaPath = nombreCarpetaPostulante(nombreCandidato);

      if (cv) {
        // Ruta final: <Nombre_Postulante>-<codigo>/<archivo del CV>
        cvPath = `${carpetaPath}/${nombreArchivoSeguro(cv.name)}`;

        const { error: errorSubida } = await cliente.storage
          .from(BUCKET_CVS)
          .upload(cvPath, cv, { contentType: cv.type, upsert: false });

        if (errorSubida) {
          throw new Error(`No se pudo subir el CV: ${errorSubida.message}`);
        }
      }

      const { data, error } = await cliente
        .from(TABLA_SOLICITUDES)
        .insert({
          candidato: nombreCandidato.trim(),
          email: email.trim(),
          familia_cargo: familiaCargo,
          cargo: nombreCargo,
          cv_path: cvPath,
          carpeta_path: carpetaPath,
        })
        .select()
        .single();

      if (error) {
        if (cvPath) {
          try {
            await cliente.storage.from(BUCKET_CVS).remove([cvPath]);
          } catch {
            /* si no se puede limpiar, igual avisamos del error original */
          }
        }

        throw new Error(`No se pudo guardar la solicitud: ${error.message}`);
      }

      return mapearSolicitud(data);
    },

    // Guarda (o actualiza) la evaluación, deja el informe como archivo en la carpeta
    // del postulante (junto al CV) y marca la solicitud como Completada.
    async guardarEvaluacion(id, { resultado, informe }) {
      const cliente = db();

      const { error } = await cliente
        .from(TABLA_EVALUACIONES)
        .upsert(
          { solicitud_id: id, resultado, informe },
          { onConflict: "solicitud_id" }
        );

      if (error) {
        throw new Error(`No se pudo guardar la evaluación: ${error.message}`);
      }

      const { data: fila, error: errorLectura } = await cliente
        .from(TABLA_SOLICITUDES)
        .select("id, candidato, cargo, cv_path, carpeta_path")
        .eq("id", id)
        .maybeSingle();

      if (errorLectura || !fila) {
        throw new Error(
          `No se pudo ubicar la carpeta del postulante: ${errorLectura?.message || "solicitud no encontrada"}`
        );
      }

      // Si la solicitud es antigua y no tiene carpeta, se crea una y se guarda su ruta.
      let carpeta = carpetaDeFila(fila);
      const carpetaNueva = !carpeta;
      if (carpetaNueva) carpeta = nombreCarpetaPostulante(fila.candidato);

      const texto = construirTextoInforme({
        id: fila.id,
        candidato: fila.candidato,
        cargo: fila.cargo,
        resultado,
        informe,
        fecha: new Date().toISOString().slice(0, 10),
      });

      const { error: errorInforme } = await cliente.storage
        .from(BUCKET_CVS)
        .upload(`${carpeta}/${NOMBRE_INFORME}`, new Blob([texto], { type: MIME_INFORME }), {
          contentType: MIME_INFORME,
          upsert: true, // permite corregir el informe y volver a guardarlo
        });

      if (errorInforme) {
        throw new Error(`No se pudo guardar el informe en la carpeta: ${errorInforme.message}`);
      }

      const cambios = carpetaNueva
        ? { estado: "Completada", carpeta_path: carpeta }
        : { estado: "Completada" };

      const { error: errorEstado } = await cliente
        .from(TABLA_SOLICITUDES)
        .update(cambios)
        .eq("id", id);

      if (errorEstado) {
        throw new Error(`No se pudo actualizar el estado: ${errorEstado.message}`);
      }
    },

    // Sube la transcripción o anotaciones de la entrevista a la carpeta del postulante.
    // Requiere que el evaluador confirme que cuenta con autorización para usarla.
    async subirTranscripcion(id, archivo, { autorizado } = {}) {
      const cliente = db();

      if (!autorizado) {
        throw new Error("Debes confirmar que cuentas con autorización para usar la transcripción.");
      }
      if (!archivo || !TIPOS_TRANSCRIPCION.includes(archivo.type)) {
        throw new Error("La transcripción debe ser un archivo de texto (.txt) o PDF.");
      }
      if (archivo.size > TAMANO_MAX_TRANSCRIPCION) {
        throw new Error("La transcripción no puede superar los 5 MB.");
      }

      const { data: fila, error: errorLectura } = await cliente
        .from(TABLA_SOLICITUDES)
        .select("id, candidato, cv_path, carpeta_path")
        .eq("id", id)
        .maybeSingle();

      if (errorLectura || !fila) {
        throw new Error(
          `No se pudo ubicar la carpeta del postulante: ${errorLectura?.message || "solicitud no encontrada"}`
        );
      }

      const carpeta = carpetaDeFila(fila);
      if (!carpeta) {
        throw new Error("La solicitud aún no tiene carpeta. Guarda primero la evaluación.");
      }

      const extension = archivo.type === "application/pdf" ? "pdf" : "txt";
      const ruta = `${carpeta}/transcripcion_entrevista.${extension}`;

      const { error } = await cliente.storage
        .from(BUCKET_CVS)
        .upload(ruta, archivo, { contentType: archivo.type, upsert: true });

      if (error) {
        throw new Error(`No se pudo subir la transcripción: ${error.message}`);
      }

      return ruta;
    },

    // URL temporal para descargar el CV (el bucket es privado)
    async obtenerUrlCV(cvPath) {
      const { data, error } = await db()
        .storage.from(BUCKET_CVS)
        .createSignedUrl(cvPath, SEGUNDOS_URL_CV);

      if (error) {
        throw new Error(`No se pudo obtener el CV: ${error.message}`);
      }

      return data.signedUrl;
    },
  };
}

// Instancia lista para usar en la app (conectada al Supabase real)
export const {
  listarSolicitudes,
  obtenerSolicitud,
  crearSolicitud,
  guardarEvaluacion,
  subirTranscripcion,
  obtenerUrlCV,
} = createSolicitudesService(supabase);
