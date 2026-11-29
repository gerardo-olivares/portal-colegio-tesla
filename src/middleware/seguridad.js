const ApiError = require('../utils/ApiError');

/**
 * Middlewares de validación y seguridad para las rutas que reciben datos.
 */

/* Elimina recursivamente las llaves que empiezan con "$" o contienen "."
   (operadores de MongoDB). Evita inyecciones NoSQL como
   { "email": { "$ne": null } }. Devuelve cuántas llaves quitó. */
const limpiar = (valor) => {
  if (!valor || typeof valor !== 'object') return 0;
  let quitadas = 0;
  for (const llave of Object.keys(valor)) {
    if (llave.startsWith('$') || llave.includes('.')) {
      delete valor[llave];
      quitadas += 1;
    } else {
      quitadas += limpiar(valor[llave]);
    }
  }
  return quitadas;
};

const sanitizarEntrada = (req, _res, next) => {
  const quitadas = limpiar(req.body) + limpiar(req.params);
  if (quitadas > 0) req.entradaSanitizada = quitadas;
  next();
};

/* Las peticiones que envían datos deben ser JSON (415 en otro caso) */
const requiereJSON = (req, _res, next) => {
  const conCuerpo = ['POST', 'PUT', 'PATCH'].includes(req.method);
  if (conCuerpo && !req.is('application/json')) {
    return next(new ApiError(415, 'El cuerpo de la petición debe enviarse como application/json.'));
  }
  next();
};

/**
 * Lista blanca de campos. Rechaza con 400 cualquier campo que no esté
 * permitido, por ejemplo alguien que intenta mandar "autor" o "rol".
 * Uso: soloCampos('titulo', 'contenido')
 */
const soloCampos = (...permitidos) => (req, _res, next) => {
  const extra = Object.keys(req.body || {}).filter((campo) => !permitidos.includes(campo));
  if (extra.length > 0) {
    return next(ApiError.badRequest(
      'La petición incluye campos no permitidos.',
      extra.map((campo) => ({ campo, mensaje: 'Campo no permitido.' }))
    ));
  }
  next();
};

/* El cuerpo de un PUT/PATCH no puede venir vacío */
const cuerpoNoVacio = (req, _res, next) => {
  if (!req.body || Object.keys(req.body).length === 0) {
    return next(ApiError.badRequest('No se envió ningún campo para actualizar.'));
  }
  next();
};

module.exports = { sanitizarEntrada, requiereJSON, soloCampos, cuerpoNoVacio, limpiar };
