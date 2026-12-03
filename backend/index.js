
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const solicitudesRoutes = require("./routes/solicitudes");
const authRoutes = require("./routes/auth");
const iaRoutes = require("./routes/ia");

const { verificarToken } = require("./middleware/auth");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares generales
app.use(cors());
app.use(express.json());

// Documentación Swagger
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Comprobación del servidor
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API de AquaChile funcionando correctamente",
    timestamp: new Date().toISOString(),
  });
});

// Autenticación pública
app.use("/api/auth", authRoutes);

// Solicitudes protegidas mediante JWT
app.use(
  "/api/solicitudes",
  verificarToken,
  solicitudesRoutes
);

// Inteligencia artificial protegida mediante JWT
app.use(
  "/api/ia",
  verificarToken,
  iaRoutes
);

// Ruta inexistente
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "La ruta solicitada no existe",
  });
});

// Manejo centralizado de errores
app.use((err, req, res, next) => {
  console.error("Error en la API:", err);

  const status = err.status || 500;

  res.status(status).json({
    success: false,
    message:
      status < 500
        ? err.message
        : "Error interno del servidor",
  });
});

// Iniciar servidor
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(
      `AquaChile API disponible en http://localhost:${PORT}`
    );
  });
}

module.exports = app;
