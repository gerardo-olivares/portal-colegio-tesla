const { Router } = require('express');
const ctrl = require('../controllers/avisos.controller');
const v = require('../validators');
const validar = require('../middleware/validar');
const { proteger, requierePermiso } = require('../middleware/auth');
const { soloCampos, cuerpoNoVacio } = require('../middleware/seguridad');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();
const CAMPOS = ['titulo', 'contenido', 'categoria', 'fechaEvento', 'fijado'];

/* Lectura pública: los padres consultan los avisos sin iniciar sesión */
router.get('/', v.listarAvisos, validar, asyncHandler(ctrl.listar));
router.get('/:id', v.idValido, validar, asyncHandler(ctrl.obtener));

/* Escritura protegida: JWT + permiso + lista blanca de campos + validación.
   La regla "el personal solo edita sus propios avisos" se revisa en el controlador. */
router.post('/', proteger, requierePermiso('avisos:crear'),
  soloCampos(...CAMPOS), v.crearAviso, validar, asyncHandler(ctrl.crear));

router.put('/:id', proteger, requierePermiso('avisos:editar-todos', 'avisos:editar-propios'),
  cuerpoNoVacio, soloCampos(...CAMPOS), v.actualizarAviso, validar, asyncHandler(ctrl.actualizar));

router.delete('/:id', proteger, requierePermiso('avisos:eliminar-todos', 'avisos:eliminar-propios'),
  v.idValido, validar, asyncHandler(ctrl.eliminar));

module.exports = router;
