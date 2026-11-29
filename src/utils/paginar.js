/**
 * Paginación para consultas de Mongoose.
 *
 * Basado en el ejemplo que generó la IA (skip + limit + countDocuments) y
 * adaptado al proyecto:
 *  - límites mínimo y máximo para que nadie pida 100 000 registros,
 *  - orden solo por campos de una lista blanca,
 *  - consulta y conteo en paralelo con Promise.all,
 *  - metadatos útiles para el frontend (tieneSiguiente, tieneAnterior),
 *  - si la página pedida no existe, devuelve la lista vacía con los datos
 *    reales de paginación en vez de un error.
 */

const leerPaginacion = (query, { limitePorDefecto = 10, limiteMaximo = 50, ordenes = {}, ordenPorDefecto } = {}) => {
  const pagina = Math.max(1, Number.parseInt(query.pagina, 10) || 1);
  const limitePedido = Number.parseInt(query.limite, 10) || limitePorDefecto;
  const limite = Math.min(Math.max(1, limitePedido), limiteMaximo);
  const orden = ordenes[query.orden] ? query.orden : ordenPorDefecto;
  return { pagina, limite, orden, sort: ordenes[orden] || {} };
};

const paginar = async (Modelo, filtro, { pagina, limite, sort, orden }, ajustarConsulta = (c) => c) => {
  const consulta = ajustarConsulta(
    Modelo.find(filtro).sort(sort).skip((pagina - 1) * limite).limit(limite)
  );

  const [data, total] = await Promise.all([consulta, Modelo.countDocuments(filtro)]);
  const paginas = Math.max(1, Math.ceil(total / limite));

  return {
    data,
    paginacion: {
      pagina,
      limite,
      total,
      paginas,
      orden,
      tieneAnterior: pagina > 1,
      tieneSiguiente: pagina < paginas,
    },
  };
};

module.exports = { leerPaginacion, paginar };
