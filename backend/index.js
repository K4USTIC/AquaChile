const express = require("express");
const cors = require("cors");
require("dotenv").config();

const solicitudesRoutes = require("./routes/solicitudes");
const authRoutes = require("./routes/auth");
const iaRoutes = require("./routes/ia");
const ofertasRoutes = require("./routes/ofertas");

const { verificarToken } = require("./middleware/auth");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Bloquea operaciones de modificación (POST, PUT, PATCH, DELETE) para el perfil Jefatura
function protegerSoloLecturaJefatura(req, res, next) {
  const rol = String(req.usuario?.rol || "").toLowerCase();
  const metodosEscritura = ["POST", "PUT", "PATCH", "DELETE"];

  if (rol === "jefatura" && metodosEscritura.includes(req.method)) {
    return res.status(403).json({
      success: false,
      message:
        "Acceso denegado: el perfil Jefatura tiene permisos exclusivamente de consulta (solo lectura).",
    });
  }
  next();
}

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API de AquaChile funcionando correctamente",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);

// En /api/ofertas solo se protegen las rutas internas /admin o métodos de escritura
app.use(
  "/api/ofertas",
  (req, res, next) => {
    if (req.method !== "GET" && !req.path.endsWith("/postular")) {
      return verificarToken(req, res, () => protegerSoloLecturaJefatura(req, res, next));
    }
    next();
  },
  ofertasRoutes
);

app.use(
  "/api/solicitudes",
  verificarToken,
  protegerSoloLecturaJefatura,
  solicitudesRoutes
);

app.use(
  "/api/ia",
  verificarToken,
  protegerSoloLecturaJefatura,
  iaRoutes
);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "La ruta solicitada no existe",
  });
});

app.use((err, req, res, next) => {
  console.error("Error en la API:", err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status < 500 ? err.message : "Error interno del servidor",
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`AquaChile API disponible en http://localhost:${PORT}`);
  });
}

module.exports = app;