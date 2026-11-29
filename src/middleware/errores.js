const ApiError = require('../utils/ApiError');
const { esProduccion } = require('../config/env');

/**
 * 404: se ejecuta cuando ninguna ruta de la API coincidió.
 */
const rutaNoEncontrada = (req, _res, next) => {
  next(ApiError.notFound(`La ruta ${req.method} ${req.originalUrl} no existe.`));
};

/**
 * Middleware central de manejo de errores (4 parámetros).
 * Traduce los errores de Mongoose, JWT, Express y de los servicios externos
 * a una respuesta JSON con el mismo formato:
 *   { ok: false, error: { status, mensaje, detalles?, requestId? } }
 */
// eslint-disable-next-line no-unused-vars
const manejadorErrores = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let status = err.status || err.statusCode || 500;
  let mensaje = err.message || 'Error interno del servidor';
  let detalles = err.detalles || null;

  if (err instanceof ApiError) {
    // ya trae status y mensaje
  } else if (err.name === 'TokenExpiredError') {
    status = 401; mensaje = 'Tu sesión expiró. Inicia sesión de nuevo.';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    status = 401; mensaje = 'Token inválido.';
  } else if (err.name === 'CastError') {
    status = 400; mensaje = 'El identificador o un valor enviado no es válido.';
  } else if (err.name === 'ValidationError') {
    status = 400;
    mensaje = 'Los datos enviados no son válidos.';
    detalles = Object.values(err.errors).map((e) => ({ campo: e.path, mensaje: e.message }));
  } else if (err.code === 11000) {
    status = 409;
    const campo = Object.keys(err.keyValue || {})[0] || 'campo';
    mensaje = `Ya existe un registro con ese ${campo}.`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400; mensaje = 'El cuerpo de la petición no es un JSON válido.';
  } else if (err.type === 'entity.too.large') {
    status = 413; mensaje = 'El cuerpo de la petición es demasiado grande.';
  } else if (err.name === 'MongooseServerSelectionError' || err.name === 'MongoNetworkError') {
    status = 503; mensaje = 'La base de datos no está disponible. Intenta en unos minutos.';
  }

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} id=${req.id}`);
    console.error(err.stack);
    if (esProduccion && status === 500) mensaje = 'Error interno del servidor';
  }

  res.status(status).json({
    ok: false,
    error: {
      status,
      mensaje,
      ...(detalles && { detalles }),
      ...(status >= 500 && req.id && { requestId: req.id }),
    },
  });
};

module.exports = { rutaNoEncontrada, manejadorErrores };
