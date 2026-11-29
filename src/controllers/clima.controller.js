const { obtenerPronostico, pronosticoPara } = require('../services/clima.service');

/** GET /api/clima   (pública) — clima actual y pronóstico de 16 días */
const actual = async (_req, res) => {
  const datos = await obtenerPronostico();
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ ok: true, data: datos });
};

/** GET /api/clima/:fecha   (pública) — pronóstico para el día de un evento */
const porFecha = async (req, res) => {
  res.json({ ok: true, data: await pronosticoPara(req.params.fecha) });
};

module.exports = { actual, porFecha };
