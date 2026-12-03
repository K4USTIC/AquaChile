
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../index.js";

describe("API de AquaChile", () => {
  it("debe comprobar que el servidor funciona", async () => {
    const respuesta = await request(app).get("/api/health");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body.success).toBe(true);
  });

  it("debe rechazar el acceso a solicitudes sin token", async () => {
    const respuesta = await request(app).get("/api/solicitudes");

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.success).toBe(false);
  });

  it("debe rechazar la generación de preguntas de IA sin token", async () => {
    const respuesta = await request(app)
      .post("/api/ia/generar-preguntas")
      .send({ id: "SOL-001" });

    expect(respuesta.status).toBe(401);
    expect(respuesta.body.success).toBe(false);
  });

  it("debe rechazar un inicio de sesión sin datos", async () => {
    const respuesta = await request(app)
      .post("/api/auth/login")
      .send({});

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.success).toBe(false);
  });

  it("debe responder 404 ante una ruta inexistente", async () => {
    const respuesta = await request(app).get("/ruta-inexistente");

    expect(respuesta.status).toBe(404);
    expect(respuesta.body.success).toBe(false);
  });
});
