const crypto = require('crypto');
const util = require('util');

/**
 * Registro de peticiones con identificador único.
 *
 *  - Cada petición recibe un id (encabezado X-Request-Id) que también aparece
 *    en los errores 500, así un error reportado por un usuario se encuentra
 *    rápido en los logs de Render.
 *  - Mide cuánto tardó la respuesta.
 *  - Usa util.debuglog de Node.js: los detalles extra solo se imprimen al
 *    ejecutar con  NODE_DEBUG=portal npm run dev
 */
const debug = util.debuglog('portal');

/* Nunca se escriben contraseñas en los logs */
const CAMPOS_SENSIBLES = ['password', 'actual', 'nueva'];
const ocultarSensibles = (body) => {
  if (!body || typeof body !== 'object') return {};
  return Object.fromEntries(Object.entries(body).map(([k, v]) => [k, CAMPOS_SENSIBLES.includes(k) ? '***' : v]));
};

const registroPeticiones = ({ silencioso = false } = {}) => (req, res, next) => {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  const inicio = process.hrtime.bigint();

  debug('→ %s %s  id=%s', req.method, req.originalUrl, req.id);

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
    if (!silencioso) {
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)} ms`);
    }
    debug('← %s %s  %d  %sms  usuario=%s  body=%j', req.method, req.originalUrl, res.statusCode, ms.toFixed(1), req.usuario?.email || '-', ocultarSensibles(req.body));
  });
  next();
};

module.exports = { registroPeticiones, debug, ocultarSensibles };
