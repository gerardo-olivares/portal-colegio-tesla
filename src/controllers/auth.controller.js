const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const ApiError = require('../utils/ApiError');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { permisosDe } = require('../config/permisos');

/* Genera un JWT firmado (HS256) con el id y el rol del usuario */
const generarToken = (usuario) =>
  jwt.sign({ sub: usuario.id, rol: usuario.rol }, jwtSecret, {
    expiresIn: jwtExpiresIn,
    algorithm: 'HS256',
  });

/* Datos de sesión que recibe el frontend */
const sesion = (usuario) => ({
  usuario,
  permisos: permisosDe(usuario.rol),
});

/**
 * POST /api/auth/login
 */
const login = async (req, res) => {
  const { email, password } = req.body;
  const usuario = await Usuario.findOne({ email }).select('+password');

  // Mismo mensaje si el correo no existe o la contraseña es incorrecta
  if (!usuario || !(await usuario.compararPassword(password))) {
    throw ApiError.unauthorized('Correo o contraseña incorrectos.');
  }
  if (!usuario.activo) {
    throw ApiError.forbidden('Tu cuenta está desactivada. Contacta a la administración.');
  }

  usuario.ultimoAcceso = new Date();
  await usuario.save({ validateModifiedOnly: true });

  const token = generarToken(usuario);
  const { exp } = jwt.decode(token);
  res.json({ ok: true, data: { token, expiraEn: new Date(exp * 1000).toISOString(), ...sesion(usuario) } });
};

/**
 * GET /api/auth/perfil   (protegida)
 * El frontend la llama al abrir la app para confirmar que el token sigue siendo válido.
 */
const perfil = (req, res) => {
  res.json({ ok: true, data: sesion(req.usuario) });
};

/**
 * PATCH /api/auth/password   (protegida)
 * Cambia la contraseña propia. Los tokens anteriores dejan de funcionar
 * y se devuelve uno nuevo.
 */
const cambiarPassword = async (req, res) => {
  const usuario = await Usuario.findById(req.usuario.id).select('+password');
  if (!(await usuario.compararPassword(req.body.actual))) {
    throw ApiError.badRequest('La contraseña actual no es correcta.', [{ campo: 'actual', mensaje: 'La contraseña actual no es correcta.' }]);
  }
  usuario.password = req.body.nueva;
  await usuario.save();
  res.json({ ok: true, data: { token: generarToken(usuario) }, mensaje: 'Contraseña actualizada.' });
};

module.exports = { login, perfil, cambiarPassword, generarToken };
