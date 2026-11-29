const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const { tienePermiso } = require('../config/permisos');
const Usuario = require('../models/Usuario');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Autenticación con JWT.
 * Lee el token del encabezado  Authorization: Bearer <token>
 * y agrega el usuario a req.usuario.
 *
 * El rol se lee de la base de datos y no del token: si un admin cambia el rol
 * de alguien o desactiva su cuenta, el cambio aplica en la siguiente petición.
 */
const proteger = asyncHandler(async (req, _res, next) => {
  const encabezado = req.headers.authorization || '';
  const [tipo, token] = encabezado.split(' ');

  if (tipo !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Debes iniciar sesión para realizar esta acción.');
  }

  // Solo se acepta HS256: evita ataques que cambian el algoritmo (p. ej. "none")
  const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });

  const usuario = await Usuario.findById(payload.sub);
  if (!usuario || !usuario.activo) {
    throw ApiError.unauthorized('El usuario del token ya no existe o está desactivado.');
  }
  if (usuario.tokenAnteriorACambio(payload.iat)) {
    throw ApiError.unauthorized('Tu contraseña cambió. Inicia sesión de nuevo.');
  }

  req.usuario = usuario;
  next();
});

/**
 * Autorización por rol.   Uso: permitir('admin')
 */
const permitir = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.usuario?.rol)) return next(ApiError.forbidden());
  next();
};

/**
 * Autorización por permiso (ver config/permisos.js).
 * Recibe uno o varios permisos; basta con tener alguno.
 * Uso: requierePermiso('usuarios:gestionar')
 */
const requierePermiso = (...permisos) => (req, _res, next) => {
  const rol = req.usuario?.rol;
  if (!permisos.some((p) => tienePermiso(rol, p))) {
    return next(ApiError.forbidden('Tu rol no tiene permiso para esta sección.'));
  }
  next();
};

module.exports = { proteger, permitir, requierePermiso };
