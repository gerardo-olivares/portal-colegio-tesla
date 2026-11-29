const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { corsOrigins, esProduccion, nodeEnv } = require('./config/env');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/errores');
const { registroPeticiones } = require('./middleware/registro');
const { sanitizarEntrada, requiereJSON } = require('./middleware/seguridad');

const app = express();

/* ---------- Configuración general ---------- */
app.disable('x-powered-by');                 // no revelar que usamos Express
app.set('trust proxy', 1);                   // necesario detrás del proxy de Render

/* ---------- Encabezados de seguridad (helmet) ----------
   CSP: el frontend de React solo carga scripts, estilos e imágenes propios;
   el clima se pide al backend, así que el navegador no habla con terceros. */
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
}));

/* ---------- CORS ----------
   El frontend de React se sirve desde el mismo origen. Además se permiten los
   orígenes de CORS_ORIGINS (el sitio del colegio en GitHub Pages y Vite en desarrollo). */
app.use(cors({
  origin: (origen, callback) => {
    if (!origen || corsOrigins.includes(origen)) return callback(null, true);
    callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-Request-Id'],
}));

/* ---------- Registro de peticiones ---------- */
app.use('/api', registroPeticiones({ silencioso: esProduccion || nodeEnv === 'test' }));

/* ---------- Cuerpo JSON + validaciones globales de la API ---------- */
app.use('/api', requiereJSON);
app.use(express.json({ limit: '20kb' }));
app.use('/api', sanitizarEntrada);

/* ---------- Rutas de la API ---------- */
app.get('/api/health', (_req, res) => {
  const estados = ['desconectada', 'conectada', 'conectando', 'desconectando'];
  res.json({
    ok: true,
    servicio: 'API Portal Colegio Tesla',
    version: '2.0.0',
    baseDeDatos: estados[mongoose.connection.readyState] || 'desconocido',
    hora: new Date().toISOString(),
  });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/avisos', require('./routes/avisos.routes'));
app.use('/api/solicitudes', require('./routes/solicitudes.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));
app.use('/api/clima', require('./routes/clima.routes'));

/* Cualquier otra ruta /api responde 404 en JSON */
app.use('/api', rutaNoEncontrada);

/* ---------- Frontend de React (carpeta client/dist, generada con npm run build) ---------- */
const carpetaFront = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(path.join(carpetaFront, 'index.html'))) {
  app.use(express.static(carpetaFront, { maxAge: '1h', index: false }));
  // React Router maneja la navegación: toda ruta que no sea /api devuelve index.html
  app.get('/{*ruta}', (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(carpetaFront, 'index.html'));
  });
}

/* ---------- Manejo de errores (siempre al final) ---------- */
app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
