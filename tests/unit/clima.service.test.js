/**
 * Pruebas unitarias del servicio de la API externa (Open-Meteo).
 * fetch se reemplaza con jest.spyOn: las pruebas no dependen de internet.
 */
const clima = require('../../src/services/clima.service');
const { respuestaEjemplo } = require('../../src/services/clima.fixture');

const respuestaHttp = (json, { ok = true, status = 200 } = {}) => ({
  ok, status, json: async () => json,
});

let espiaFetch;
beforeEach(() => {
  clima.limpiarCache();
  espiaFetch = jest.spyOn(global, 'fetch');
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('obtenerPronostico', () => {
  test('consulta Open-Meteo con las coordenadas y transforma la respuesta', async () => {
    espiaFetch.mockResolvedValue(respuestaHttp(respuestaEjemplo()));
    const datos = await clima.obtenerPronostico();

    const url = new URL(espiaFetch.mock.calls[0][0]);
    expect(url.hostname).toBe('api.open-meteo.com');
    expect(url.searchParams.get('latitude')).toBe('18.9242');
    expect(url.searchParams.get('forecast_days')).toBe('16');
    expect(datos.actual).toMatchObject({ temperatura: 25, descripcion: 'Mayormente despejado', icono: 'despejado' });
    expect(datos.dias).toHaveLength(16);
    expect(datos.dias[3]).toMatchObject({ descripcion: 'Lluvia ligera', probLluvia: 70 });
    expect(datos.desactualizado).toBe(false);
  });

  test('usa la caché: dos llamadas seguidas hacen una sola petición externa', async () => {
    espiaFetch.mockResolvedValue(respuestaHttp(respuestaEjemplo()));
    await clima.obtenerPronostico();
    const segunda = await clima.obtenerPronostico();
    expect(espiaFetch).toHaveBeenCalledTimes(1);
    expect(segunda.desdeCache).toBe(true);
  });

  test('peticiones simultáneas comparten la misma llamada', async () => {
    espiaFetch.mockResolvedValue(respuestaHttp(respuestaEjemplo()));
    await Promise.all([clima.obtenerPronostico(), clima.obtenerPronostico(), clima.obtenerPronostico()]);
    expect(espiaFetch).toHaveBeenCalledTimes(1);
  });

  test('si la red falla y no hay caché responde 503', async () => {
    espiaFetch.mockRejectedValue(new TypeError('fetch failed'));
    await expect(clima.obtenerPronostico()).rejects.toMatchObject({ status: 503 });
  });

  test('si se agota el tiempo responde 503 con mensaje de tiempo', async () => {
    const error = new Error('timeout'); error.name = 'TimeoutError';
    espiaFetch.mockRejectedValue(error);
    await expect(clima.obtenerPronostico()).rejects.toThrow(/tardó demasiado/);
  });

  test('si Open-Meteo responde un error HTTP responde 502', async () => {
    espiaFetch.mockResolvedValue(respuestaHttp({ error: true, reason: 'Invalid' }, { ok: false, status: 400 }));
    await expect(clima.obtenerPronostico()).rejects.toMatchObject({ status: 502 });
  });

  test('si la respuesta no tiene el formato esperado responde 502', async () => {
    espiaFetch.mockResolvedValue(respuestaHttp({ daily: { time: ['2026-01-01'] } }));
    await expect(clima.obtenerPronostico()).rejects.toThrow(/formato inesperado/);
  });

  test('si falla después de tener datos, devuelve los guardados marcados como desactualizados', async () => {
    espiaFetch.mockResolvedValueOnce(respuestaHttp(respuestaEjemplo()));
    await clima.obtenerPronostico();
    espiaFetch.mockRejectedValueOnce(new TypeError('fetch failed'));
    const datos = await clima.obtenerPronostico({ ahora: Date.now() + clima.TTL_MS + 1 });
    expect(datos.desactualizado).toBe(true);
    expect(datos.actual.temperatura).toBe(25);
  });
});

describe('pronosticoPara(fecha)', () => {
  test('una fecha pasada no consulta la API', async () => {
    const r = await clima.pronosticoPara('2020-01-01');
    expect(r).toEqual({ fecha: '2020-01-01', disponible: false, motivo: 'La fecha ya pasó.' });
    expect(espiaFetch).not.toHaveBeenCalled();
  });

  test('una fecha dentro de los 16 días devuelve su pronóstico', async () => {
    const json = respuestaEjemplo();
    espiaFetch.mockResolvedValue(respuestaHttp(json));
    const fecha = json.daily.time[2];
    const r = await clima.pronosticoPara(fecha < clima.hoyEnZona() ? clima.hoyEnZona() : fecha);
    expect(r.disponible).toBe(true);
    expect(r).toHaveProperty('max');
  });

  test('una fecha lejana avisa que aún no hay pronóstico', async () => {
    espiaFetch.mockResolvedValue(respuestaHttp(respuestaEjemplo()));
    const r = await clima.pronosticoPara('2099-12-31');
    expect(r.disponible).toBe(false);
    expect(r.motivo).toMatch(/16 días/);
  });
});

describe('recomendaciones y códigos', () => {
  test('genera consejos según lluvia, UV, calor y frío', () => {
    const r = clima.recomendaciones({ max: 33, min: 8, probLluvia: 80, uv: 9, icono: 'lluvia' });
    expect(r).toHaveLength(4);
  });

  test('traduce los códigos WMO y maneja códigos desconocidos', () => {
    expect(clima.describir(95).descripcion).toBe('Tormenta eléctrica');
    expect(clima.describir(1234).descripcion).toBe('Sin datos');
  });
});
