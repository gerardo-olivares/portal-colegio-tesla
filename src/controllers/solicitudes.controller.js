const Solicitud = require('../models/Solicitud');
const ApiError = require('../utils/ApiError');
const { leerPaginacion, paginar } = require('../utils/paginar');
const { escaparRegex } = require('./avisos.controller');

const ORDENES = {
  recientes: { createdAt: -1 },
  antiguos: { createdAt: 1 },
  nombre: { nombre: 1 },
};

/**
 * POST /api/solicitudes   (pública)
 * La usan los padres desde el formulario de contacto.
 */
const crear = async (req, res) => {
  const { nombre, email, telefono, nivel, mensaje } = req.body;
  const solicitud = await Solicitud.create({ nombre, email, telefono, nivel, mensaje });
  res.status(201).json({
    ok: true,
    data: { id: solicitud.id },
    mensaje: '¡Gracias! Recibimos tu solicitud y te contactaremos pronto.',
  });
};

/**
 * GET /api/solicitudes   (permiso solicitudes:ver)
 * Filtros:    ?estado=nueva  ?nivel=primaria  ?q=texto  ?desde=&hasta= (fecha de recepción)
 * Paginación: ?pagina=1&limite=10&orden=recientes|antiguos|nombre
 */
const listar = async (req, res) => {
  const { estado, nivel, q, desde, hasta } = req.query;
  const filtro = {};
  if (estado) filtro.estado = estado;
  if (nivel) filtro.nivel = nivel;
  if (q) {
    const regex = new RegExp(escaparRegex(q), 'i');
    filtro.$or = [{ nombre: regex }, { email: regex }, { mensaje: regex }];
  }
  // Fechas en hora del centro de México (UTC-6)
  if (desde || hasta) {
    filtro.createdAt = {
      ...(desde && { $gte: new Date(`${desde}T00:00:00-06:00`) }),
      ...(hasta && { $lte: new Date(`${hasta}T23:59:59.999-06:00`) }),
    };
  }

  const opciones = leerPaginacion(req.query, { limitePorDefecto: 10, ordenes: ORDENES, ordenPorDefecto: 'recientes' });

  const [resultado, porEstado] = await Promise.all([
    paginar(Solicitud, filtro, opciones),
    Solicitud.aggregate([{ $group: { _id: '$estado', total: { $sum: 1 } } }]),
  ]);

  const resumen = { nueva: 0, contactada: 0, cerrada: 0 };
  porEstado.forEach(({ _id, total }) => { if (_id in resumen) resumen[_id] = total; });

  res.json({ ok: true, ...resultado, resumen });
};

/** GET /api/solicitudes/:id   (permiso solicitudes:ver) */
const obtener = async (req, res) => {
  const solicitud = await Solicitud.findById(req.params.id).populate('atendidaPor', 'nombre');
  if (!solicitud) throw ApiError.notFound('La solicitud no existe.');
  res.json({ ok: true, data: solicitud });
};

/**
 * PATCH /api/solicitudes/:id   (permiso solicitudes:actualizar)
 * Cambia el estado (nueva -> contactada -> cerrada) y/o las notas internas.
 */
const actualizar = async (req, res) => {
  const cambios = {};
  if (req.body.estado !== undefined) cambios.estado = req.body.estado;
  if (req.body.notas !== undefined) cambios.notas = req.body.notas;
  cambios.atendidaPor = req.usuario.id;

  const solicitud = await Solicitud.findByIdAndUpdate(req.params.id, cambios, {
    returnDocument: 'after',
    runValidators: true,
  }).populate('atendidaPor', 'nombre');
  if (!solicitud) throw ApiError.notFound('La solicitud no existe.');
  res.json({ ok: true, data: solicitud });
};

/** DELETE /api/solicitudes/:id   (permiso solicitudes:eliminar, solo admin) */
const eliminar = async (req, res) => {
  const solicitud = await Solicitud.findByIdAndDelete(req.params.id);
  if (!solicitud) throw ApiError.notFound('La solicitud no existe.');
  res.json({ ok: true, data: { id: solicitud.id }, mensaje: 'Solicitud eliminada.' });
};

module.exports = { crear, listar, obtener, actualizar, eliminar };
