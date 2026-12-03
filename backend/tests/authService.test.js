import { describe, it, expect, afterEach, beforeAll } from "vitest";

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { iniciarSesion } = require("../services/authService");

describe("authService - iniciarSesion", () => {
  const entornoOriginal = {
    AUTH_EMAIL: process.env.AUTH_EMAIL,
    AUTH_PASSWORD_HASH: process.env.AUTH_PASSWORD_HASH,
    JWT_SECRET: process.env.JWT_SECRET,
  };

  const correo = "evaluador@aquachile.com";
  const password = "ClaveSegura123!";
  const secreto = "secreto-de-prueba-aquachile";

  let passwordHash;

  beforeAll(async () => {
    passwordHash = await bcrypt.hash(password, 10);
  });

  afterEach(() => {
    for (const [clave, valor] of Object.entries(entornoOriginal)) {
      if (valor === undefined) {
        delete process.env[clave];
      } else {
        process.env[clave] = valor;
      }
    }
  });

  it("debe informar error 500 si falta la configuración", async () => {
    delete process.env.AUTH_EMAIL;
    delete process.env.AUTH_PASSWORD_HASH;
    delete process.env.JWT_SECRET;

    await expect(
      iniciarSesion(correo, password)
    ).rejects.toMatchObject({
      message: "La autenticación no está configurada en el servidor",
      status: 500,
    });
  });

  it("debe rechazar un correo incorrecto", async () => {
    process.env.AUTH_EMAIL = correo;
    process.env.AUTH_PASSWORD_HASH = passwordHash;
    process.env.JWT_SECRET = secreto;

    await expect(
      iniciarSesion("otro@aquachile.com", password)
    ).rejects.toMatchObject({
      message: "Correo o contraseña incorrectos",
      status: 401,
    });
  });

  it("debe rechazar una contraseña incorrecta", async () => {
    process.env.AUTH_EMAIL = correo;
    process.env.AUTH_PASSWORD_HASH = passwordHash;
    process.env.JWT_SECRET = secreto;

    await expect(
      iniciarSesion(correo, "ContraseñaIncorrecta")
    ).rejects.toMatchObject({
      message: "Correo o contraseña incorrectos",
      status: 401,
    });
  });

  it("debe aceptar correo con mayúsculas y espacios", async () => {
    process.env.AUTH_EMAIL = correo;
    process.env.AUTH_PASSWORD_HASH = passwordHash;
    process.env.JWT_SECRET = secreto;

    const resultado = await iniciarSesion(
      "  EVALUADOR@AQUACHILE.COM  ",
      password
    );

    expect(resultado.usuario.correo).toBe(correo);
    expect(resultado.usuario.rol).toBe("evaluador");
  });

  it("debe generar un JWT válido con rol evaluador y expiración de 8 horas", async () => {
    process.env.AUTH_EMAIL = correo;
    process.env.AUTH_PASSWORD_HASH = passwordHash;
    process.env.JWT_SECRET = secreto;

    const resultado = await iniciarSesion(correo, password);
    const contenido = jwt.verify(resultado.token, secreto);

    expect(contenido.correo).toBe(correo);
    expect(contenido.rol).toBe("evaluador");
    expect(contenido.exp - contenido.iat).toBe(8 * 60 * 60);
    expect(resultado.usuario).toEqual({
      correo,
      rol: "evaluador",
    });
  });
});