const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/auth.controller');
const v = require('../validators');
const validar = require('../middleware/validar');
const { proteger } = require('../middleware/auth');
const { soloCampos } = require('../middleware/seguridad');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();

// Limita los intentos de inicio de sesión para frenar ataques de fuerza bruta
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.LIMITE_LOGIN) || 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,       // solo cuentan los intentos fallidos
  message: { ok: false, error: { status: 429, mensaje: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.' } },
});

router.post('/login', limiteLogin, soloCampos('email', 'password'), v.login, validar, asyncHandler(ctrl.login));
router.get('/perfil', proteger, ctrl.perfil);
router.patch('/password', proteger, soloCampos('actual', 'nueva'), v.cambiarPassword, validar, asyncHandler(ctrl.cambiarPassword));

module.exports = router;
