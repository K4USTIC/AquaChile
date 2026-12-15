import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  validarDatosOferta,
  validarDatosPostulacion,
} = require("../validators/ofertasValidator");
const { generarNombreCarpetaPrivada } = require("../services/ofertasService");

describe("Validadores de Ofertas y Postulaciones", () => {
  it("valida correctamente una oferta completa", () => {
    const errores = validarDatosOferta({
      titulo: "Analista de Calidad",
      familia: "Calidad",
      ubicacion: "Calbuco, Los Lagos",
      modalidad: "Presencial",
      vacantes: 2,
      estado: "Publicada",
    });
    expect(errores).toEqual([]);
  });

  it("rechaza ofertas con título vacío, modalidad inválida o vacantes <= 0", () => {
    const errores = validarDatosOferta({
      titulo: "",
      familia: "",
      ubicacion: "PM",
      modalidad: "Espacial",
      vacantes: 0,
      estado: "Inexistente",
    });
    expect(errores.length).toBeGreaterThanOrEqual(5);
  });

  it("valida una postulación con datos y CV PDF válido", () => {
    const errores = validarDatosPostulacion({
      nombre_completo: "Camila Rojas Soto",
      correo: "camila@ejemplo.cl",
      telefono: "+56 9 1234 5678",
      cv_nombre: "cv_camila.pdf",
      cv_tipo: "application/pdf",
      cv_base64: "JVBERi0xLjQKJcfs...",
    });
    expect(errores).toEqual([]);
  });

  it("rechaza postulación sin CV, correo inválido o formato no permitido", () => {
    const errores = validarDatosPostulacion({
      nombre_completo: "Ca",
      correo: "correo-malo",
      telefono: "123",
      cv_nombre: "foto.png",
      cv_tipo: "image/png",
      cv_base64: "iVBORw0KGgo=",
    });
    expect(errores.length).toBe(4);
  });
});

describe("Generación de carpeta privada para CV", () => {
  it("genera identificador único sanitizado con nombre del postulante", () => {
    const carpeta = generarNombreCarpetaPrivada("Camila Rojas Soto");
    expect(carpeta).toMatch(/^Camila_Rojas_Soto-[a-f0-9]{4}$/);
  });
});
