const { body, param, query } = require('express-validator');
const { CATEGORIAS } = require('../models/Aviso');
const { NIVELES, ESTADOS } = require('../models/Solicitud');
const { ROLES } = require('../models/Usuario');

/* ---------- Reutilizables ---------- */
const idValido = param('id').isMongoId().withMessage('El identificador no es válido.');

const paginacion = [
  query('pagina').optional().isInt({ min: 1, max: 10000 }).withMessage('"pagina" debe ser un número mayor a 0.'),
  query('limite').optional().isInt({ min: 1, max: 50 }).withMessage('"limite" debe estar entre 1 y 50.'),
];

const busqueda = query('q').optional().trim().isLength({ max: 60 }).withMessage('La búsqueda es demasiado larga (máximo 60 caracteres).');

const rangoFechas = [
  query('desde').optional().isISO8601({ strict: true }).withMessage('"desde" debe tener formato AAAA-MM-DD.'),
  query('hasta').optional().isISO8601({ strict: true }).withMessage('"hasta" debe tener formato AAAA-MM-DD.')
    .custom((hasta, { req }) => !req.query.desde || new Date(hasta) >= new Date(req.query.desde))
    .withMessage('"hasta" no puede ser anterior a "desde".'),
];

const password = (campo = 'password') => body(campo)
  .isString().withMessage('La contraseña debe ser texto.')
  .isLength({ min: 8, max: 72 }).withMessage('La contraseña debe tener entre 8 y 72 caracteres.')
  .matches(/\d/).withMessage('La contraseña debe incluir al menos un número.')
  .matches(/[A-Za-z]/).withMessage('La contraseña debe incluir al menos una letra.');

const email = body('email').isString().withMessage('Escribe un correo electrónico válido.').trim().isEmail().withMessage('Escribe un correo electrónico válido.').toLowerCase();

/* ---------- Autenticación ---------- */
const login = [
  email,
  body('password').isString().withMessage('La contraseña debe ser texto.').notEmpty().withMessage('La contraseña es obligatoria.'),
];

const cambiarPassword = [
  body('actual').isString().notEmpty().withMessage('Escribe tu contraseña actual.'),
  password('nueva'),
  body('nueva').custom((nueva, { req }) => nueva !== req.body.actual).withMessage('La nueva contraseña debe ser distinta a la actual.'),
];

/* ---------- Usuarios (solo admin) ---------- */
const crearUsuario = [
  body('nombre').isString().trim().isLength({ min: 2, max: 80 }).withMessage('El nombre debe tener entre 2 y 80 caracteres.'),
  email,
  password(),
  body('rol').optional().isIn(ROLES).withMessage(`El rol debe ser: ${ROLES.join(', ')}.`),
];

const actualizarUsuario = [
  idValido,
  body('nombre').optional().isString().trim().isLength({ min: 2, max: 80 }).withMessage('El nombre debe tener entre 2 y 80 caracteres.'),
  body('rol').optional().isIn(ROLES).withMessage(`El rol debe ser: ${ROLES.join(', ')}.`),
  body('activo').optional().isBoolean({ strict: true }).withMessage('"activo" debe ser true o false.'),
];

const listarUsuarios = [
  ...paginacion,
  busqueda,
  query('rol').optional().isIn(ROLES).withMessage('Rol no válido.'),
  query('activo').optional().isIn(['true', 'false']).withMessage('"activo" debe ser true o false.'),
];

/* ---------- Avisos ---------- */
const reglasAviso = (opcional = false) => {
  const campo = (nombre) => (opcional ? body(nombre).optional() : body(nombre));
  return [
    campo('titulo').isString().withMessage('El título debe ser texto.').trim().isLength({ min: 3, max: 120 }).withMessage('El título debe tener entre 3 y 120 caracteres.'),
    campo('contenido').isString().withMessage('El contenido debe ser texto.').trim().isLength({ min: 10, max: 2000 }).withMessage('El contenido debe tener entre 10 y 2000 caracteres.'),
    body('categoria').optional().isIn(CATEGORIAS).withMessage(`La categoría debe ser: ${CATEGORIAS.join(', ')}.`),
    body('fechaEvento').optional({ values: 'null' }).isISO8601({ strict: true }).withMessage('La fecha del evento no es válida (formato AAAA-MM-DD).'),
    body('fijado').optional().isBoolean({ strict: true }).withMessage('"fijado" debe ser true o false.'),
  ];
};

const crearAviso = reglasAviso(false);
const actualizarAviso = [idValido, ...reglasAviso(true)];

const listarAvisos = [
  ...paginacion,
  busqueda,
  ...rangoFechas,
  query('categoria').optional().isIn(CATEGORIAS).withMessage('Categoría no válida.'),
  query('eventos').optional().isIn(['proximos', 'pasados']).withMessage('"eventos" debe ser proximos o pasados.'),
  query('orden').optional().isIn(['recientes', 'antiguos', 'fecha-evento']).withMessage('Orden no válido.'),
];

/* ---------- Solicitudes de informes ---------- */
const crearSolicitud = [
  body('nombre').isString().trim().isLength({ min: 3, max: 80 }).withMessage('El nombre debe tener entre 3 y 80 caracteres.'),
  email,
  body('telefono').optional({ values: 'falsy' }).isString().trim()
    .matches(/^[\d\s+()-]{8,20}$/).withMessage('El teléfono no es válido.'),
  body('nivel').optional().isIn(NIVELES).withMessage(`El nivel debe ser: ${NIVELES.join(', ')}.`),
  body('mensaje').isString().trim().isLength({ min: 10, max: 1000 }).withMessage('El mensaje debe tener entre 10 y 1000 caracteres.'),
];

const actualizarSolicitud = [
  idValido,
  body('estado').optional().isIn(ESTADOS).withMessage(`El estado debe ser: ${ESTADOS.join(', ')}.`),
  body('notas').optional().isString().trim().isLength({ max: 1000 }).withMessage('Las notas pueden tener máximo 1000 caracteres.'),
];

const listarSolicitudes = [
  ...paginacion,
  busqueda,
  ...rangoFechas,
  query('estado').optional().isIn(ESTADOS).withMessage('Estado no válido.'),
  query('nivel').optional().isIn(NIVELES).withMessage('Nivel no válido.'),
  query('orden').optional().isIn(['recientes', 'antiguos', 'nombre']).withMessage('Orden no válido.'),
];

/* ---------- Clima ---------- */
const climaFecha = [
  param('fecha').isISO8601({ strict: true }).withMessage('La fecha debe tener formato AAAA-MM-DD.')
    .isLength({ min: 10, max: 10 }).withMessage('La fecha debe tener formato AAAA-MM-DD.'),
];

module.exports = {
  idValido,
  login,
  cambiarPassword,
  crearUsuario,
  actualizarUsuario,
  listarUsuarios,
  crearAviso,
  actualizarAviso,
  listarAvisos,
  crearSolicitud,
  actualizarSolicitud,
  listarSolicitudes,
  climaFecha,
};
