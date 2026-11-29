const { Router } = require('express');
const ctrl = require('../controllers/usuarios.controller');
const v = require('../validators');
const validar = require('../middleware/validar');
const { proteger, requierePermiso } = require('../middleware/auth');
const { soloCampos, cuerpoNoVacio } = require('../middleware/seguridad');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();

/* Toda la sección de usuarios es exclusiva del administrador */
router.use(proteger, requierePermiso('usuarios:gestionar'));

router.get('/', v.listarUsuarios, validar, asyncHandler(ctrl.listar));
router.post('/', soloCampos('nombre', 'email', 'password', 'rol'), v.crearUsuario, validar, asyncHandler(ctrl.crear));
router.patch('/:id', cuerpoNoVacio, soloCampos('nombre', 'rol', 'activo'), v.actualizarUsuario, validar, asyncHandler(ctrl.actualizar));
router.delete('/:id', v.idValido, validar, asyncHandler(ctrl.eliminar));

module.exports = router;
