const { Router } = require('express');
const ctrl = require('../controllers/clima.controller');
const v = require('../validators');
const validar = require('../middleware/validar');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();

/* Datos de la API externa Open-Meteo, ya validados y traducidos */
router.get('/', asyncHandler(ctrl.actual));
router.get('/:fecha', v.climaFecha, validar, asyncHandler(ctrl.porFecha));

module.exports = router;
