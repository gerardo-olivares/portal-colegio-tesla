const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/solicitudes.controller');
const v = require('../validators');
const validar = require('../middleware/validar');
const { proteger, requierePermiso } = require('../middleware/auth');
const { soloCampos, cuerpoNoVacio } = require('../middleware/seguridad');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();

// Evita que alguien inunde el formulario público con solicitudes falsas
const limiteEnvios = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.LIMITE_SOLICITUDES) || 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { ok: false, error: { status: 429, mensaje: 'Has enviado demasiadas solicitudes. Inténtalo más tarde.' } },
});

/* Pública: los padres envían solicitudes de informes */
router.post('/', limiteEnvios, soloCampos('nombre', 'email', 'telefono', 'nivel', 'mensaje'),
  v.crearSolicitud, validar, asyncHandler(ctrl.crear));

/* Protegidas: personal y admin las consultan; solo el admin las elimina */
router.use(proteger);
router.get('/', requierePermiso('solicitudes:ver'), v.listarSolicitudes, validar, asyncHandler(ctrl.listar));
router.get('/:id', requierePermiso('solicitudes:ver'), v.idValido, validar, asyncHandler(ctrl.obtener));
router.patch('/:id', requierePermiso('solicitudes:actualizar'), cuerpoNoVacio, soloCampos('estado', 'notas'),
  v.actualizarSolicitud, validar, asyncHandler(ctrl.actualizar));
router.delete('/:id', requierePermiso('solicitudes:eliminar'), v.idValido, validar, asyncHandler(ctrl.eliminar));

module.exports = router;
