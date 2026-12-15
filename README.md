# AquaChile — Sistema de Gestión de Evaluaciones Psicolaborales

## 1. Descripción general

AquaChile es una aplicación web orientada a la gestión y seguimiento de solicitudes de evaluaciones psicolaborales de candidatos a procesos de selección.

El sistema permite centralizar la información de los candidatos, recibir sus currículums, administrar solicitudes, gestionar evaluaciones y coordinar entrevistas laborales desde una plataforma integrada.

La solución está compuesta por una aplicación frontend, una API backend y servicios externos que complementan las funcionalidades del sistema.

## 2. Objetivo del proyecto

Desarrollar una aplicación web que permita:

- Registrar solicitudes de evaluación psicolaboral.
- Almacenar los datos de los candidatos.
- Adjuntar y almacenar currículums vitae.
- Consultar y administrar solicitudes desde un Dashboard.
- Gestionar los estados de las solicitudes.
- Registrar y consultar evaluaciones.
- Enviar correos electrónicos de confirmación.
- Programar entrevistas mediante Google Calendar.
- Incorporar herramientas de inteligencia artificial para apoyar la preparación de entrevistas.

## 3. Alcance funcional

### Funcionalidades implementadas

| Funcionalidad | Descripción |
|---|---|
| Registro de solicitudes | Formulario para ingresar candidatos y sus antecedentes. |
| Gestión de CV | Carga y almacenamiento de currículums en Supabase Storage. |
| Dashboard | Visualización de solicitudes e indicadores generales. |
| Búsqueda y filtros | Localización de candidatos por nombre, cargo, identificador y estado. |
| Evaluaciones | Consulta y gestión de resultados e informes. |
| Autenticación | Inicio de sesión y protección de rutas mediante JWT en el backend. |
| Correos electrónicos | Confirmación de recepción de solicitudes mediante Resend. |
| Calendario | Programación de entrevistas mediante Google Calendar. |
| Inteligencia artificial | Integración backend preparada para generar preguntas de entrevista a partir del cargo y CV del candidato. |

### Flujo principal

1. El candidato completa el formulario de solicitud.
2. Se ingresan sus datos personales y antecedentes laborales.
3. Se adjunta el currículum vitae.
4. La información se almacena en Supabase.
5. Se envía un correo de confirmación al candidato.
6. La solicitud aparece en el Dashboard.
7. El evaluador consulta y gestiona la solicitud.
8. Se registra la evaluación correspondiente.
9. Se puede programar una entrevista mediante Google Calendar.

## 4. Arquitectura tecnológica

El proyecto utiliza una arquitectura dividida en tres componentes principales:

- Frontend: interfaz de usuario desarrollada con React.
- Backend: API REST desarrollada con Node.js y Express.
- Servicios externos: Supabase, Resend y Google Calendar mediante Supabase Edge Functions.

### Tecnologías utilizadas

| Tecnología | Función |
|---|---|
| React 18 | Desarrollo de la interfaz de usuario. |
| JavaScript / JSX | Componentes y lógica del frontend. |
| React Router DOM | Navegación entre vistas. |
| CSS | Estilos y presentación visual. |
| Node.js | Entorno de ejecución del backend. |
| Express 5 | Desarrollo de la API REST. |
| Supabase | Servicios de base de datos, autenticación de servicios y almacenamiento. |
| PostgreSQL | Motor de base de datos. |
| Supabase Storage | Almacenamiento de currículums. |
| Supabase Edge Functions | Ejecución de integraciones externas. |
| JWT | Autenticación y protección de rutas de la API. |
| bcryptjs | Verificación de contraseñas. |
| Resend | Envío de correos electrónicos. |
| Google Calendar API | Programación de entrevistas. |
| Google Gemini API | Integración de inteligencia artificial. |
| Vitest | Pruebas automatizadas. |
| React Testing Library | Pruebas de componentes. |
| Supertest | Pruebas de endpoints HTTP. |
| Swagger / OpenAPI | Documentación de la API. |
| Git y GitHub | Control de versiones. |

### 4.1 Frontend

El frontend está desarrollado con React y es responsable de:

- Presentar los formularios de ingreso.
- Mostrar el Dashboard de solicitudes.
- Permitir la navegación entre las secciones.
- Consultar y gestionar información de los candidatos.
- Mostrar los detalles de las evaluaciones.
- Permitir la programación de entrevistas.

Archivos principales:

- `src/App.jsx`
- `src/components/`
- `src/services/`
- `src/lib/supabaseClient.js`

### 4.2 Backend

El backend está desarrollado con Node.js y Express.

Proporciona una API REST que permite gestionar las solicitudes, controlar el acceso mediante JWT y ejecutar operaciones relacionadas con los candidatos.

También contiene los servicios necesarios para procesar currículums y preparar la generación de preguntas mediante inteligencia artificial.

### 4.3 Servicios externos

Las integraciones externas se ejecutan mediante Supabase Edge Functions:

- `enviar-confirmacion`: gestión del envío de correos electrónicos mediante Resend.
- `programar-entrevista`: integración con Google Calendar para crear eventos de entrevistas.

## 5. Modelo de datos

La base de datos utiliza PostgreSQL mediante Supabase.

### Tabla: solicitudes

Almacena la información de cada solicitud de evaluación.

| Campo | Descripción |
|---|---|
| id | Identificador único de la solicitud. |
| candidato | Nombre del candidato. |
| email | Correo electrónico del candidato. |
| familia_cargo | Familia o área del cargo. |
| cargo | Cargo al que postula. |
| cv_path | Ruta del archivo CV almacenado. |
| estado | Estado actual de la solicitud. |
| fecha_solicitud | Fecha de creación de la solicitud. |

Los estados utilizados son:

- `Pendiente`
- `En Proceso`
- `Completada`

### Tabla: evaluaciones

Almacena la información correspondiente a las evaluaciones psicolaborales.

| Campo | Descripción |
|---|---|
| id | Identificador de la evaluación. |
| solicitud_id | Referencia a la solicitud correspondiente. |
| resultado | Resultado de la evaluación. |
| informe | Observaciones e información del informe. |

### Tabla: entrevistas

Almacena las entrevistas programadas para los candidatos.

| Campo | Descripción |
|---|---|
| id | Identificador de la entrevista. |
| solicitud_id | Solicitud asociada al candidato. |
| fecha_inicio | Fecha y hora de inicio. |
| fecha_fin | Fecha y hora de término. |
| google_event_id | Identificador del evento creado en Google Calendar. |
| enlace_reunion | Enlace de reunión, cuando está disponible. |
| estado | Estado de la entrevista. |

### Almacenamiento de documentos

Los archivos CV se almacenan en el bucket privado `cvs` de Supabase Storage.

La base de datos conserva la ruta del archivo mediante el campo `cv_path`, evitando almacenar los documentos directamente dentro de las tablas.

## 6. Funcionamiento de las principales funcionalidades

### 6.1 Registro de solicitudes

1. El candidato completa el formulario.
2. Se validan los campos ingresados.
3. Se carga el CV en Supabase Storage.
4. Se registra la información en la tabla `solicitudes`.
5. Se genera un identificador de solicitud.
6. Se envía una confirmación por correo electrónico mediante Resend.

### 6.2 Dashboard

El Dashboard consulta las solicitudes almacenadas y presenta:

- Total de solicitudes.
- Solicitudes pendientes.
- Solicitudes en evaluación.
- Listado de candidatos.
- Búsqueda por candidato, cargo o identificador.
- Filtros por estado.
- Acceso al detalle de cada solicitud.

### 6.3 Evaluaciones

El módulo de evaluación permite consultar los antecedentes del candidato, gestionar su evaluación y registrar los resultados e informes correspondientes.

Al completar una evaluación, el estado de la solicitud puede actualizarse a `Completada`.

### 6.4 Programación de entrevistas

La integración con Google Calendar permite programar entrevistas desde el sistema.

El proceso contempla:

1. Selección de una solicitud.
2. Ingreso de fecha y horario.
3. Envío de los datos a la función `programar-entrevista`.
4. Autorización mediante las credenciales configuradas de Google.
5. Creación del evento en Google Calendar.
6. Registro de los datos de la entrevista en Supabase.

La aplicación conserva el identificador del evento de Google para relacionarlo con la solicitud correspondiente.

### 6.5 Confirmación por correo electrónico

La integración con Resend permite enviar un correo al candidato después de registrar correctamente su solicitud.

El mensaje confirma la recepción de los antecedentes e informa que el equipo de AquaChile se comunicará posteriormente para continuar con el proceso.

### 6.6 Inteligencia artificial

El backend incorpora una integración con Google Gemini para generar preguntas de entrevista a partir de:

- Familia del cargo.
- Nombre del cargo.
- Información extraída del currículum vitae.

La integración contempla la descarga del CV desde Supabase Storage, extracción del texto y envío de los antecedentes al servicio de inteligencia artificial.

El objetivo es apoyar al evaluador en la preparación de entrevistas mediante preguntas técnicas y relacionadas con las competencias del cargo.

**Estado actual:** la integración técnica está desarrollada, pero el acceso al servicio Gemini está temporalmente limitado por las condiciones del nivel gratuito del proveedor. El botón de generación de preguntas se encuentra visible en el Dashboard, mientras se evalúa una alternativa para habilitar esta funcionalidad en una siguiente etapa.

La herramienta está pensada como apoyo al evaluador y no como un mecanismo automático de selección o descarte de candidatos.

## 7. Estructura del proyecto

```text
AquaChile/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── Dashboard/
│   │   ├── EvaluacionDetalle/
│   │   └── SolicitudEvaluacionForm/
│   │
│   ├── constants/
│   ├── lib/
│   ├── services/
│   ├── utils/
│   └── App.jsx
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── validators/
│   ├── index.js
│   ├── package.json
│   ├── .env.example
│   └── README.md
│
├── supabase/
│   ├── functions/
│   │   ├── enviar-confirmacion/
│   │   ├── programar-entrevista/
│   │   └── _shared/
│   ├── schema.sql
│   └── config.toml
│
├── package.json
├── README.md
└── .gitignore
```

### Descripción de las carpetas

| Carpeta | Responsabilidad |
|---|---|
| `src/components/` | Componentes visuales y módulos funcionales. |
| `src/services/` | Servicios de comunicación y operaciones del frontend. |
| `src/lib/` | Configuración del cliente Supabase. |
| `src/constants/` | Constantes y catálogos. |
| `src/utils/` | Funciones auxiliares y validaciones. |
| `backend/config/` | Configuración de servicios y documentación Swagger. |
| `backend/controllers/` | Controladores de las solicitudes HTTP. |
| `backend/middleware/` | Autenticación y protección de rutas. |
| `backend/routes/` | Definición de endpoints. |
| `backend/services/` | Lógica de negocio, almacenamiento y procesamiento de CV. |
| `backend/validators/` | Validación de datos recibidos por la API. |
| `backend/tests/` | Pruebas automatizadas del backend. |
| `supabase/functions/` | Funciones para integraciones externas. |
| `supabase/schema.sql` | Estructura de la base de datos. |

## 8. Instalación y ejecución

### Requisitos previos

- Node.js.
- npm.
- Git.
- Acceso al proyecto Supabase.
- Editor de código compatible, como Visual Studio Code.

### 8.1 Clonar el repositorio

```bash
git clone https://github.com/K4USTIC/AquaChile.git
cd AquaChile
git checkout rama-base
```

### 8.2 Instalar dependencias del frontend

Desde la raíz del proyecto:

```bash
npm install
```

### 8.3 Configurar el frontend

Crear un archivo `.env` en la raíz del proyecto:

```env
REACT_APP_SUPABASE_URL=URL_DEL_PROYECTO_SUPABASE
REACT_APP_SUPABASE_ANON_KEY=CLAVE_PUBLICA_DEL_PROYECTO
```

### 8.4 Instalar dependencias del backend

Desde la raíz:

```bash
cd backend
npm install
```

Crear el archivo `backend/.env` utilizando como referencia `backend/.env.example`.

Configurar las variables correspondientes:

```env
PORT=4000

SUPABASE_URL=URL_DEL_PROYECTO_SUPABASE
SUPABASE_SERVICE_ROLE_KEY=CLAVE_PRIVADA_DE_SERVICIO

JWT_SECRET=SECRETO_ALEATORIO_SEGURO

AUTH_EMAIL=CORREO_DEL_EVALUADOR
AUTH_PASSWORD_HASH=HASH_BCRYPT_DE_LA_CONTRASENA

GEMINI_API_KEY=CLAVE_DE_GEMINI
```

Las credenciales deben configurarse localmente y nunca publicarse en GitHub.

### 8.5 Ejecutar el backend

Desde la carpeta `backend`:

```bash
npm run dev
```

La API estará disponible en:

`http://localhost:4000`

### 8.6 Ejecutar el frontend

En otra terminal, desde la raíz del proyecto:

```bash
npm start
```

La aplicación estará disponible en:

`http://localhost:3000`

**Importante:** el frontend y el backend deben ejecutarse en terminales independientes.

## 9. API REST

La API está desarrollada con Express y utiliza JWT para proteger las rutas que requieren autenticación.

### Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Comprobar funcionamiento de la API. |
| POST | `/api/auth/login` | Iniciar sesión y obtener JWT. |
| GET | `/api/solicitudes` | Listar solicitudes. |
| GET | `/api/solicitudes/:id` | Obtener una solicitud. |
| POST | `/api/solicitudes` | Crear una solicitud. |
| PATCH | `/api/solicitudes/:id/estado` | Actualizar el estado. |
| DELETE | `/api/solicitudes/:id` | Eliminar una solicitud. |
| POST | `/api/ia/generar-preguntas` | Solicitar generación de preguntas para una solicitud. |

Las rutas protegidas requieren el encabezado:

```http
Authorization: Bearer TOKEN
```

### Documentación Swagger

La documentación de la API está disponible en:

`http://localhost:4000/api-docs`

## 10. Supabase y configuración de servicios externos

La estructura de la base de datos se encuentra en:

`supabase/schema.sql`

El proyecto Supabase debe contar con las tablas y recursos necesarios para el funcionamiento de la aplicación:

- Tabla `solicitudes`.
- Tabla `evaluaciones`.
- Tabla `entrevistas`.
- Bucket privado `cvs`.
- Políticas de acceso correspondientes.

### Supabase Edge Functions

El proyecto utiliza las siguientes funciones:

| Función | Responsabilidad |
|---|---|
| `enviar-confirmacion` | Envío de correos mediante Resend. |
| `programar-entrevista` | Creación de eventos en Google Calendar. |

Estas funciones requieren sus respectivas credenciales y variables de entorno configuradas de manera segura en Supabase.

Para Google Calendar se utilizan credenciales OAuth de Google.

Para Resend se requiere la clave de API correspondiente.

Las credenciales administrativas y claves privadas no deben incorporarse al frontend ni publicarse en el repositorio.

## 11. Pruebas automatizadas

El proyecto incorpora Vitest para verificar el funcionamiento de sus componentes y servicios.

### Pruebas del frontend

Desde la raíz del proyecto:

```bash
npm test
```

Modo interactivo:

```bash
npm run test:watch
```

Cobertura:

```bash
npm run test:coverage
```

Se utilizan React Testing Library y herramientas complementarias para probar componentes, interacciones, servicios y validaciones.

### Pruebas del backend

Desde la carpeta `backend`:

```bash
npm test
```

Modo interactivo:

```bash
npm run test:watch
```

Se utiliza Vitest junto con Supertest para comprobar:

- Funcionamiento del endpoint de salud.
- Protección de las rutas mediante JWT.
- Validación del inicio de sesión.
- Respuestas HTTP.
- Comportamiento de rutas inexistentes.

Las pruebas automatizadas permiten detectar errores y verificar el comportamiento esperado de las funcionalidades.

## 12. Construcción para producción

Para generar una versión compilada del frontend:

Desde la raíz del proyecto:

```bash
npm run build
```

El comando utiliza React Scripts y genera los archivos optimizados para su posterior despliegue.

Para ejecutar el backend en modo producción:

Desde la carpeta `backend`:

```bash
npm start
```

## 13. Validación funcional realizada

Durante el desarrollo y las pruebas de integración se verificaron los siguientes aspectos:

- Conexión del frontend con Supabase.
- Registro de solicitudes.
- Generación de identificadores.
- Carga y almacenamiento de currículums.
- Visualización de solicitudes en el Dashboard.
- Búsqueda y filtros de candidatos.
- Gestión de estados.
- Acceso protegido a la API mediante JWT.
- Funcionamiento del backend y sus endpoints.
- Envío de correos de confirmación mediante Resend.
- Programación y creación de eventos en Google Calendar.
- Ejecución de pruebas automatizadas del frontend y backend.

La integración de inteligencia artificial se encuentra desarrollada en el backend, pero pendiente de habilitación efectiva del proveedor externo.

## 14. Consideraciones de seguridad

Debido a que el sistema administra currículums y resultados de evaluaciones psicolaborales, se deben considerar controles de seguridad adecuados.

Entre las medidas y mejoras relevantes se encuentran:

- Protección de rutas mediante autenticación.
- Uso de JWT para las operaciones protegidas del backend.
- Verificación de contraseñas mediante bcryptjs.
- Almacenamiento de credenciales en variables de entorno.
- Protección de documentos y datos personales.
- Configuración de políticas RLS en Supabase.
- Restricción del acceso a los informes de evaluación.
- Control de permisos para las operaciones administrativas.
- Exclusión de archivos `.env` del control de versiones.

La puesta en producción requiere revisar y reforzar los permisos, políticas de acceso y mecanismos de protección de datos.

## 15. Próximas etapas

Como parte de la evolución del proyecto se consideran:

- Habilitar la generación de preguntas mediante un proveedor de IA compatible.
- Ampliar las funcionalidades de evaluación.
- Fortalecer la administración de usuarios y roles.
- Mejorar los controles de seguridad.
- Ampliar los indicadores del Dashboard.
- Continuar fortaleciendo las pruebas automatizadas.
- Preparar el despliegue de la aplicación.

## 16. Repositorio

**Proyecto:** AquaChile — Sistema de Gestión de Evaluaciones Psicolaborales.

**Repositorio GitHub:**

https://github.com/K4USTIC/AquaChile

**Rama de presentación:** `rama-base`

---

**Documento técnico del proyecto AquaChile.**