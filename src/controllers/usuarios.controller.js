const Usuario = require('../models/Usuario');
const ApiError = require('../utils/ApiError');
const { leerPaginacion, paginar } = require('../utils/paginar');
const { escaparRegex } = require('./avisos.controller');

const ORDENES = {
  nombre: { nombre: 1 },
  recientes: { createdAt: -1 },
};

/**
 * GET /api/usuarios   (solo admin)
 * Filtros: ?rol=personal  ?activo=true  ?q=texto   Paginación: ?pagina&limite&orden
 */
const listar = async (req, res) => {
  const { rol, activo, q } = req.query;
  const filtro = {};
  if (rol) filtro.rol = rol;
  if (activo !== undefined) filtro.activo = activo === 'true';
  if (q) {
    const regex = new RegExp(escaparRegex(q), 'i');
    filtro.$or = [{ nombre: regex }, { email: regex }];
  }
  const opciones = leerPaginacion(req.query, { limitePorDefecto: 10, ordenes: ORDENES, ordenPorDefecto: 'nombre' });
  res.json({ ok: true, ...(await paginar(Usuario, filtro, opciones)) });
};

/** POST /api/usuarios   (solo admin) — crea una cuenta para el personal */
const crear = async (req, res) => {
  const { nombre, email, password, rol } = req.body;
  if (await Usuario.exists({ email })) throw ApiError.conflict('Ya existe una cuenta con ese correo.');
  const usuario = await Usuario.create({ nombre, email, password, rol });
  res.status(201).json({ ok: true, data: usuario });
};

/**
 * PATCH /api/usuarios/:id   (solo admin) — cambia nombre, rol o activo.
 * Un admin no puede quitarse a sí mismo el rol ni desactivarse: así el
 * portal nunca se queda sin administrador por accidente.
 */
const actualizar = async (req, res) => {
  const esElMismo = req.params.id === String(req.usuario.id);
  if (esElMismo && (req.body.rol === 'personal' || req.body.activo === false)) {
    throw ApiError.badRequest('No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.');
  }

  const usuario = await Usuario.findById(req.params.id);
  if (!usuario) throw ApiError.notFound('El usuario no existe.');

  ['nombre', 'rol', 'activo'].forEach((campo) => {
    if (req.body[campo] !== undefined) usuario[campo] = req.body[campo];
  });
  await usuario.save();
  res.json({ ok: true, data: usuario });
};

/** DELETE /api/usuarios/:id   (solo admin) */
const eliminar = async (req, res) => {
  if (req.params.id === String(req.usuario.id)) {
    throw ApiError.badRequest('No puedes eliminar tu propia cuenta.');
  }
  const usuario = await Usuario.findByIdAndDelete(req.params.id);
  if (!usuario) throw ApiError.notFound('El usuario no existe.');
  res.json({ ok: true, data: { id: usuario.id }, mensaje: 'Usuario eliminado.' });
};

module.exports = { listar, crear, actualizar, eliminar };
