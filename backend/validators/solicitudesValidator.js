
const { body, param } = require("express-validator");

const validarCrearSolicitud = [
  body("candidato")
    .trim()
    .notEmpty()
    .withMessage("El nombre del candidato es obligatorio")
    .isLength({ max: 150 })
    .withMessage("El nombre no puede superar los 150 caracteres"),

  body("email")
    .optional({ values: "null" })
    .trim()
    .isEmail()
    .withMessage("El correo electrónico no es válido"),

  body("familia_cargo")
    .trim()
    .notEmpty()
    .withMessage("La familia del cargo es obligatoria"),

  body("cargo")
    .trim()
    .notEmpty()
    .withMessage("El cargo es obligatorio"),

  body("cv_path")
    .optional({ values: "null" })
    .isString()
    .withMessage("La ruta del CV debe ser un texto"),
];

const validarIdSolicitud = [
  param("id")
    .trim()
    .notEmpty()
    .withMessage("El código de solicitud es obligatorio")
    .matches(/^SOL-\d{3,}$/)
    .withMessage("El código debe tener el formato SOL-001"),
];

const validarEstadoSolicitud = [
  ...validarIdSolicitud,

  body("estado")
    .isIn(["Pendiente", "En Proceso", "Completada"])
    .withMessage("El estado de la solicitud no es válido"),
];

module.exports = {
  validarCrearSolicitud,
  validarIdSolicitud,
  validarEstadoSolicitud,
};
