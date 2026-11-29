/**
 * Pruebas unitarias de la utilidad de paginación (src/utils/paginar.js)
 */
const { leerPaginacion, paginar } = require('../../src/utils/paginar');
const { consultaFalsa } = require('../helpers');

const ORDENES = { recientes: { createdAt: -1 }, nombre: { nombre: 1 } };

describe('leerPaginacion', () => {
  test('usa los valores por defecto si no se envía nada', () => {
    expect(leerPaginacion({}, { limitePorDefecto: 10, ordenes: ORDENES, ordenPorDefecto: 'recientes' }))
      .toEqual({ pagina: 1, limite: 10, orden: 'recientes', sort: { createdAt: -1 } });
  });

  test('limita el máximo de registros por página', () => {
    expect(leerPaginacion({ limite: '5000' }, { limiteMaximo: 50 }).limite).toBe(50);
  });

  test('corrige páginas y límites inválidos', () => {
    const r = leerPaginacion({ pagina: '-3', limite: 'abc' }, { limitePorDefecto: 9 });
    expect(r.pagina).toBe(1);
    expect(r.limite).toBe(9);
  });

  test('ignora un orden que no está en la lista blanca', () => {
    const r = leerPaginacion({ orden: 'password' }, { ordenes: ORDENES, ordenPorDefecto: 'nombre' });
    expect(r.sort).toEqual({ nombre: 1 });
  });
});

describe('paginar', () => {
  const Modelo = { find: jest.fn(), countDocuments: jest.fn() };

  test('calcula skip y metadatos de la página 2', async () => {
    const consulta = consultaFalsa([{ id: 4 }, { id: 5 }, { id: 6 }]);
    Modelo.find.mockReturnValue(consulta);
    Modelo.countDocuments.mockResolvedValue(8);

    const r = await paginar(Modelo, { activo: true }, { pagina: 2, limite: 3, sort: { nombre: 1 }, orden: 'nombre' });

    expect(consulta.skip).toHaveBeenCalledWith(3);
    expect(consulta.limit).toHaveBeenCalledWith(3);
    expect(Modelo.countDocuments).toHaveBeenCalledWith({ activo: true });
    expect(r.paginacion).toEqual({ pagina: 2, limite: 3, total: 8, paginas: 3, orden: 'nombre', tieneAnterior: true, tieneSiguiente: true });
  });

  test('con 0 resultados reporta 1 página y sin siguiente', async () => {
    Modelo.find.mockReturnValue(consultaFalsa([]));
    Modelo.countDocuments.mockResolvedValue(0);
    const r = await paginar(Modelo, {}, { pagina: 1, limite: 10, sort: {} });
    expect(r.paginacion).toMatchObject({ total: 0, paginas: 1, tieneSiguiente: false, tieneAnterior: false });
  });

  test('permite ajustar la consulta (populate)', async () => {
    const consulta = consultaFalsa([]);
    Modelo.find.mockReturnValue(consulta);
    Modelo.countDocuments.mockResolvedValue(0);
    await paginar(Modelo, {}, { pagina: 1, limite: 10, sort: {} }, (c) => c.populate('autor', 'nombre'));
    expect(consulta.populate).toHaveBeenCalledWith('autor', 'nombre');
  });
});
