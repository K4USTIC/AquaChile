
# AquaChile Backend

API REST desarrollada con Node.js y Express para gestionar solicitudes de evaluación psicolaboral de AquaChile.

## Tecnologías

- Node.js
- Express
- Supabase
- JWT (JSON Web Token)
- bcryptjs
- express-validator
- Swagger / OpenAPI
- Vitest
- Supertest

## Arquitectura

El backend utiliza una arquitectura por capas:

- `config/`: configuración de servicios externos y Swagger.
- `controllers/`: recepción y respuesta de solicitudes HTTP.
- `middleware/`: autenticación y protección de rutas.
- `routes/`: definición de endpoints.
- `services/`: lógica de negocio y acceso a Supabase.
- `validators/`: validación de datos.
- `tests/`: pruebas automatizadas.

## Instalación

Desde la carpeta backend:

```bash
npm install
```

Crear un archivo `.env` a partir de `.env.example` y configurar las variables necesarias.

## Ejecución

Modo desarrollo:

```bash
npm run dev
```

Modo producción:

```bash
npm start
```

La API estará disponible en:

http://localhost:4000

## Documentación Swagger

http://localhost:4000/api-docs

## Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/health | Comprobar funcionamiento |
| POST | /api/auth/login | Iniciar sesión y obtener JWT |
| GET | /api/solicitudes | Listar solicitudes |
| GET | /api/solicitudes/:id | Obtener solicitud |
| POST | /api/solicitudes | Crear solicitud |
| PATCH | /api/solicitudes/:id/estado | Actualizar estado |
| DELETE | /api/solicitudes/:id | Eliminar solicitud |

Las rutas de solicitudes requieren autenticación JWT mediante el encabezado:

`Authorization: Bearer TOKEN`

## Pruebas

Ejecutar:

```bash
npm test
```

Las pruebas verifican el funcionamiento de la API, el control de acceso, la validación del inicio de sesión y las respuestas HTTP.

## Seguridad

- Las contraseñas se verifican mediante bcrypt.
- La autenticación utiliza tokens JWT.
- Las rutas de solicitudes están protegidas.
- Las claves privadas se almacenan en variables de entorno.
- El archivo `.env` está excluido de Git.
