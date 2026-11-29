const Aviso = require('../models/Aviso');
const ApiError = require('../utils/ApiError');
const { leerPaginacion, paginar } = require('../utils/paginar');
const { tienePermiso } = require('../config/permisos');
const { hoyEnZona } = require('../services/clima.service');

/* Escapa caracteres especiales para usar texto del usuario en una RegExp */
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ORDENES = {
  recientes: { fijado: -1, createdAt: -1 },
  antiguos: { createdAt: 1 },
  'fecha-evento': { fechaEvento: 1, createdAt: -1 },
};

const CAMPOS = ['titulo', 'contenido', 'categoria', 'fechaEvento', 'fijado'];
const tomarCampos = (body) => Object.fromEntries(Object.entries(body).filter(([c]) => CAMPOS.includes(c)));

/**
 * GET /api/avisos   (pública)
 * Filtros:    ?categoria=primaria  ?q=junta  ?eventos=proximos|pasados
 *             ?desde=2026-12-01&hasta=2026-12-31  (fecha del evento)
 * Paginación: ?pagina=1&limite=10&orden=recientes|antiguos|fecha-evento
 */
const listar = async (req, res) => {
  const { categoria, q, eventos, desde, hasta } = req.query;
  const filtro = {};

  if (categoria) filtro.categoria = categoria;
  if (q) {
    const regex = new RegExp(escaparRegex(q), 'i');
    filtro.$or = [{ titulo: regex }, { contenido: regex }];
  }

  // fechaEvento se guarda como medianoche UTC del día (AAAA-MM-DD)
  const hoy = new Date(`${hoyEnZona()}T00:00:00Z`);
  if (eventos === 'proximos') filtro.fechaEvento = { $gte: hoy };
  if (eventos === 'pasados') filtro.fechaEvento = { $lt: hoy, $ne: null };
  if (desde || hasta) {
    filtro.fechaEvento = {
      ...(filtro.fechaEvento || {}),
      ...(desde && { $gte: new Date(`${desde}T00:00:00Z`) }),
      ...(hasta && { $lte: new Date(`${hasta}T23:59:59Z`) }),
    };
  }

  const opciones = leerPaginacion(req.query, {
    limitePorDefecto: 9,
    ordenes: ORDENES,
    ordenPorDefecto: eventos === 'proximos' ? 'fecha-evento' : 'recientes',
  });
  const resultado = await paginar(Aviso, filtro, opciones, (c) => c.populate('autor', 'nombre'));
  res.json({ ok: true, ...resultado });
};

/** GET /api/avisos/:id   (pública) */
const obtener = async (req, res) => {
  const aviso = await Aviso.findById(req.params.id).populate('autor', 'nombre');
  if (!aviso) throw ApiError.notFound('El aviso no existe.');
  res.json({ ok: true, data: aviso });
};

/** POST /api/avisos   (permiso avisos:crear) */
const crear = async (req, res) => {
  const aviso = await Aviso.create({ ...tomarCampos(req.body), autor: req.usuario.id });
  await aviso.populate('autor', 'nombre');
  res.status(201).json({ ok: true, data: aviso });
};

/**
 * Regla de propiedad: el admin puede modificar cualquier aviso;
 * el personal solo los que publicó.
 */
const verificarPropiedad = (aviso, usuario, accion) => {
  if (tienePermiso(usuario.rol, `avisos:${accion}-todos`)) return;
  const esAutor = aviso.autor && String(aviso.autor._id || aviso.autor) === String(usuario.id);
  if (!(esAutor && tienePermiso(usuario.rol, `avisos:${accion}-propios`))) {
    throw ApiError.forbidden('Solo puedes modificar los avisos que tú publicaste.');
  }
};

/** PUT /api/avisos/:id */
const actualizar = async (req, res) => {
  const aviso = await Aviso.findById(req.params.id);
  if (!aviso) throw ApiError.notFound('El aviso no existe.');
  verificarPropiedad(aviso, req.usuario, 'editar');

  aviso.set(tomarCampos(req.body));
  await aviso.save();
  await aviso.populate('autor', 'nombre');
  res.json({ ok: true, data: aviso });
};

/** DELETE /api/avisos/:id */
const eliminar = async (req, res) => {
  const aviso = await Aviso.findById(req.params.id);
  if (!aviso) throw ApiError.notFound('El aviso no existe.');
  verificarPropiedad(aviso, req.usuario, 'eliminar');

  await aviso.deleteOne();
  res.json({ ok: true, data: { id: aviso.id }, mensaje: 'Aviso eliminado.' });
};

module.exports = { listar, obtener, crear, actualizar, eliminar, verificarPropiedad, escaparRegex };
