import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
const jwt = require("jsonwebtoken");
const { verificarToken } = require("../middleware/auth");

describe("Middleware verificarToken", () => {
  const secretoOriginal = process.env.JWT_SECRET;
  const secreto = "secreto-de-prueba-aquachile";

  let req;
  let res;
  let next;

  beforeEach(() => {
    req = { headers: {} };

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };

    next = vi.fn();
    process.env.JWT_SECRET = secreto;
  });

  afterEach(() => {
    if (secretoOriginal === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = secretoOriginal;
    }
  });

  it("debe rechazar una solicitud sin token", () => {
    verificarToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Se requiere un token de autenticación",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("debe rechazar un encabezado con formato incorrecto", () => {
    req.headers.authorization = "Basic token-invalido";

    verificarToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Se requiere un token de autenticación",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("debe responder 500 si no existe JWT_SECRET", () => {
    delete process.env.JWT_SECRET;
    req.headers.authorization = "Bearer token";

    verificarToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "La autenticación no está configurada en el servidor",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("debe rechazar un token inválido", () => {
    req.headers.authorization = "Bearer token-falso";

    verificarToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Token inválido o no autorizado",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("debe rechazar un token expirado", () => {
    const token = jwt.sign(
      { correo: "evaluador@aquachile.com" },
      secreto,
      { expiresIn: -1 }
    );

    req.headers.authorization = `Bearer ${token}`;

    verificarToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "La sesión ha expirado",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("debe aceptar un token válido y continuar", () => {
    const usuario = {
      correo: "evaluador@aquachile.com",
      rol: "evaluador",
    };

    const token = jwt.sign(usuario, secreto);
    req.headers.authorization = `Bearer ${token}`;

    verificarToken(req, res, next);

    expect(req.usuario).toMatchObject(usuario);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });
});
