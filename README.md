# Portal Colegio Tesla

Aplicación Full Stack del **Colegio Tesla** (preescolar y primaria, Cuernavaca, Morelos).
Las familias consultan avisos y eventos con el **pronóstico del clima** y envían solicitudes de
informes. El personal entra a un **panel con roles** para publicar avisos, dar seguimiento a las
solicitudes y administrar usuarios.

- **Producción:** https://portal-colegio-tesla.onrender.com
- **Frontend:** React 19 + React Router 7 (Vite), responsivo, con sesiones JWT
- **Backend:** Node.js + Express 5, MongoDB Atlas con Mongoose
- **Seguridad:** JWT con roles y permisos, helmet (CSP), validación, sanitización NoSQL, límite de intentos
- **API externa:** [Open-Meteo](https://open-meteo.com) (clima actual y pronóstico de 16 días)
- **Pruebas:** 97 pruebas con Jest + supertest (unitarias, funcionales y de seguridad), cobertura ≈ 90 %
- **Despliegue:** Render (Blueprint) · Dockerfile y docker-compose opcionales · CI con GitHub Actions

> Entrega final del reto de **Desarrollo Full Stack**, Universidad Tecmilenio. Autor: Gerardo Olivares Mijares.

---

## Estructura

```
portal-colegio-tesla/
├── src/                          # BACKEND (Express)
│   ├── server.js                 # Arranque: conecta MongoDB y levanta el servidor
│   ├── app.js                    # Middlewares, rutas /api y frontend de React
│   ├── config/
│   │   ├── env.js                # Variables de entorno (dotenv) y validación
│   │   ├── db.js                 # Conexión a MongoDB
│   │   ├── permisos.js           # Tabla de permisos por rol
│   │   └── adminInicial.js       # Crea el admin si la BD está vacía
│   ├── models/                   # Usuario, Aviso, Solicitud (Mongoose)
│   ├── controllers/              # auth, avisos, solicitudes, usuarios, clima
│   ├── routes/                   # Rutas y cadena de middlewares de cada recurso
│   ├── middleware/
│   │   ├── auth.js               # proteger (JWT), permitir (rol), requierePermiso
│   │   ├── seguridad.js          # sanitizarEntrada, requiereJSON, soloCampos, cuerpoNoVacio
│   │   ├── validar.js            # Respuesta 400 con errores por campo
│   │   ├── registro.js           # X-Request-Id, tiempos y util.debuglog
│   │   └── errores.js            # 404 y manejador central de errores
│   ├── services/clima.service.js # Consumo de Open-Meteo (timeout, caché, validación)
│   ├── utils/paginar.js          # Paginación reutilizable
│   ├── validators/index.js       # Reglas de express-validator
│   └── scripts/seed.js           # Datos de ejemplo
├── client/                       # FRONTEND (React + Vite)
│   └── src/
│       ├── router.jsx            # Rutas (públicas, panel, dinámicas, lazy)
│       ├── context/AuthContext.jsx  # Sistema de sesiones
│       ├── api/cliente.js        # fetch + token + manejo de errores
│       ├── components/           # Layouts, RutaProtegida, ClimaWidget, Paginacion…
│       ├── hooks/                # useConsulta, useFiltrosURL
│       ├── pages/publico/        # Inicio, Avisos, AvisoDetalle, Contacto, Login
│       └── pages/panel/          # Resumen, Avisos, Solicitudes, Usuarios, Mi cuenta
├── tests/
│   ├── unit/                     # paginación, middlewares, permisos, servicio de clima
│   ├── funcionales/              # API completa con base de datos de pruebas
│   └── seguridad/                # JWT, escalada de privilegios, NoSQL, XSS, fuerza bruta
├── docs/peticiones.http          # Peticiones de ejemplo (REST Client / Postman)
├── .github/workflows/ci.yml      # Pruebas + build en cada push
├── render.yaml                   # Despliegue en Render
├── Dockerfile · docker-compose.yml
└── .env.example
```

## Ejecutar en local

Requisitos: Node.js 20+ y MongoDB (local, Docker o Atlas).

```bash
npm install                   # dependencias del backend
npm install --prefix client   # dependencias del frontend
cp .env.example .env          # Windows: copy .env.example .env  → edita los valores
npm run seed                  # admin, cuenta de personal y datos de ejemplo
npm run dev                   # API en http://localhost:3000
npm run dev:client            # React en http://localhost:5173 (otra terminal)
```

Para probar como en producción: `npm run build` y luego `npm start` → http://localhost:3000

Con Docker (opcional): `docker compose up --build`

| Script | Descripción |
|---|---|
| `npm run dev` / `npm start` | Backend con recarga / producción |
| `npm run dev:client` | Frontend de React con Vite |
| `npm run build` | Compila React en `client/dist` (lo sirve Express) |
| `npm run debug` | Backend con el inspector de Node (`--inspect`, puerto 9229) |
| `npm test` | Todas las pruebas |
| `npm run test:unit` / `npm run test:seguridad` | Por tipo |
| `npm run test:coverage` | Pruebas con reporte de cobertura |

**Depurar:** `NODE_DEBUG=portal npm run dev` muestra cada petición con su id, cuerpo, tiempo y
usuario. En VS Code, `.vscode/launch.json` trae configuraciones para depurar el backend y las pruebas.

## Roles y permisos

| Permiso | admin | personal |
|---|:-:|:-:|
| Publicar avisos | ✔ | ✔ |
| Editar / eliminar **cualquier** aviso | ✔ | |
| Editar / eliminar **sus** avisos | ✔ | ✔ |
| Ver y dar seguimiento a solicitudes | ✔ | ✔ |
| Eliminar solicitudes | ✔ | |
| Administrar usuarios | ✔ | |

## Endpoints

Base: `/api`. Las rutas protegidas requieren `Authorization: Bearer <token>`.

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/auth/login` | Público | Devuelve token, expiración, usuario y permisos |
| GET | `/auth/perfil` | Sesión | Usuario y permisos actuales |
| PATCH | `/auth/password` | Sesión | Cambia la contraseña e invalida tokens anteriores |
| GET | `/avisos` | Público | Filtros `categoria, q, eventos, desde, hasta` + `pagina, limite, orden` |
| GET | `/avisos/:id` | Público | Detalle |
| POST | `/avisos` | avisos:crear | Crea un aviso |
| PUT | `/avisos/:id` | Autor o admin | Actualiza |
| DELETE | `/avisos/:id` | Autor o admin | Elimina |
| POST | `/solicitudes` | Público | Formulario de informes (límite 20/h por IP) |
| GET | `/solicitudes` | solicitudes:ver | Filtros `estado, nivel, q, desde, hasta` + paginación + resumen |
| GET | `/solicitudes/:id` | solicitudes:ver | Detalle |
| PATCH | `/solicitudes/:id` | solicitudes:actualizar | Estado y notas internas |
| DELETE | `/solicitudes/:id` | Admin | Elimina |
| GET | `/usuarios` | Admin | Filtros `rol, activo, q` + paginación |
| POST | `/usuarios` | Admin | Crea una cuenta |
| PATCH | `/usuarios/:id` | Admin | Cambia nombre, rol o activo |
| DELETE | `/usuarios/:id` | Admin | Elimina |
| GET | `/clima` | Público | Clima actual y 16 días (Open-Meteo) |
| GET | `/clima/:fecha` | Público | Pronóstico para el día de un evento |
| GET | `/health` | Público | Estado del servicio y de la base de datos |

Respuesta paginada:

```json
{ "ok": true, "data": [ ... ],
  "paginacion": { "pagina": 2, "limite": 10, "total": 34, "paginas": 4,
                  "orden": "recientes", "tieneAnterior": true, "tieneSiguiente": true } }
```

Errores: `{ "ok": false, "error": { "status": 400, "mensaje": "...", "detalles": [{ "campo": "...", "mensaje": "..." }] } }`
Códigos usados: 200, 201, 400, 401, 403, 404, 409, 413, 415, 429, 502, 503.

## Despliegue en Render

1. Render → **New → Blueprint** → conectar este repositorio (lee `render.yaml`).
2. Capturar `MONGODB_URI` (Atlas), `ADMIN_EMAIL` y `ADMIN_PASSWORD`. `JWT_SECRET` lo genera Render.
3. Cada push a `main` se despliega solo: `npm ci && npm run build` y `npm start`.

En el plan gratuito el servicio se suspende tras 15 minutos sin uso; la primera visita tarda ~50 s.
