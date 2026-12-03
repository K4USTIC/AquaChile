
const swaggerJsdoc = require("swagger-jsdoc");

const opciones = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "AquaChile API",
      version: "1.0.0",
      description:
        "API REST para la gestión de solicitudes de evaluación psicolaboral, candidatos y entrevistas de AquaChile.",
    },
    servers: [
      {
        url: "http://localhost:4000",
        description: "Servidor local de desarrollo",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Introduce el token JWT obtenido al iniciar sesión.",
        },
      },
      schemas: {
        Solicitud: {
          type: "object",
          properties: {
            id: {
              type: "string",
              example: "SOL-001",
            },
            candidato: {
              type: "string",
              example: "Juan Pérez",
            },
            email: {
              type: "string",
              example: "juan@ejemplo.cl",
            },
            familia_cargo: {
              type: "string",
              example: "Recursos Humanos",
            },
            cargo: {
              type: "string",
              example: "Analista de Selección",
            },
            cv_path: {
              type: "string",
              nullable: true,
            },
            estado: {
              type: "string",
              enum: ["Pendiente", "En Proceso", "Completada"],
            },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            message: {
              type: "string",
              example: "Error de validación",
            },
          },
        },
      },
    },
  },
  apis: ["./routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(opciones);

module.exports = swaggerSpec;
