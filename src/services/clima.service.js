const ApiError = require('../utils/ApiError');
const { clima: config } = require('../config/env');
const { debug } = require('../middleware/registro');

/**
 * Servicio de clima: consume la API REST de Open-Meteo (https://open-meteo.com).
 *
 *  - No requiere llave: es gratuita para uso no comercial.
 *  - Se consulta desde el backend, no desde el navegador: así el frontend
 *    recibe los datos ya validados y traducidos, y la API externa no se
 *    llama una vez por cada visitante (hay caché de 15 minutos).
 *  - Si Open-Meteo falla o tarda más de 5 s, se usa la última respuesta
 *    guardada (marcada como "desactualizada"); si no hay ninguna, se responde
 *    503 con un mensaje claro en lugar de tumbar la aplicación.
 */

const URL_BASE = 'https://api.open-meteo.com/v1/forecast';
const DIAS_PRONOSTICO = 16;          // máximo que permite Open-Meteo
const TTL_MS = 15 * 60 * 1000;       // 15 minutos
const TIMEOUT_MS = 5000;

/* Códigos WMO que usa Open-Meteo, traducidos al español */
const CODIGOS = {
  0: ['Despejado', 'despejado'],
  1: ['Mayormente despejado', 'despejado'],
  2: ['Parcialmente nublado', 'nublado-parcial'],
  3: ['Nublado', 'nublado'],
  45: ['Niebla', 'niebla'],
  48: ['Niebla con escarcha', 'niebla'],
  51: ['Llovizna ligera', 'llovizna'],
  53: ['Llovizna', 'llovizna'],
  55: ['Llovizna intensa', 'llovizna'],
  56: ['Llovizna helada', 'llovizna'],
  57: ['Llovizna helada intensa', 'llovizna'],
  61: ['Lluvia ligera', 'lluvia'],
  63: ['Lluvia', 'lluvia'],
  65: ['Lluvia intensa', 'lluvia'],
  66: ['Lluvia helada', 'lluvia'],
  67: ['Lluvia helada intensa', 'lluvia'],
  71: ['Nevada ligera', 'nieve'],
  73: ['Nevada', 'nieve'],
  75: ['Nevada intensa', 'nieve'],
  77: ['Granizo fino', 'nieve'],
  80: ['Chubascos ligeros', 'lluvia'],
  81: ['Chubascos', 'lluvia'],
  82: ['Chubascos fuertes', 'lluvia'],
  85: ['Chubascos de nieve', 'nieve'],
  86: ['Chubascos de nieve fuertes', 'nieve'],
  95: ['Tormenta eléctrica', 'tormenta'],
  96: ['Tormenta con granizo', 'tormenta'],
  97: ['Tormenta fuerte', 'tormenta'],
  99: ['Tormenta fuerte con granizo', 'tormenta'],
};

const describir = (codigo) => {
  const [descripcion, icono] = CODIGOS[codigo] || ['Sin datos', 'desconocido'];
  return { codigo, descripcion, icono };
};

const redondear = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : null);

/* Fecha de hoy (AAAA-MM-DD) en la zona horaria del colegio */
const hoyEnZona = (zona = config.zona) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/* Consejos para la comunidad escolar según el pronóstico del día */
const recomendaciones = ({ max, min, probLluvia, uv, icono }) => {
  const lista = [];
  if (icono === 'tormenta') lista.push('Se esperan tormentas: considera reprogramar actividades al aire libre.');
  else if (probLluvia !== null && probLluvia >= 60) lista.push('Alta probabilidad de lluvia: prevé un espacio techado y pide impermeable.');
  if (uv !== null && uv >= 8) lista.push('Índice UV muy alto: recomienda gorra, bloqueador y agua.');
  if (max !== null && max >= 31) lista.push('Día caluroso: asegura sombra e hidratación para los alumnos.');
  if (min !== null && min <= 10) lista.push('Mañana fría: recuerda a las familias enviar suéter.');
  return lista;
};

/* ---------- Validación de la respuesta externa ----------
   Nunca se confía en que la API externa responda con el formato esperado. */
const validarRespuesta = (json) => {
  const d = json?.daily;
  const c = json?.current;
  const valido = c && typeof c.temperature_2m === 'number'
    && d && Array.isArray(d.time) && d.time.length > 0
    && ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_probability_max']
      .every((campo) => Array.isArray(d[campo]) && d[campo].length === d.time.length);
  if (!valido) throw ApiError.badGateway('El servicio de clima respondió con un formato inesperado.');
};

/* ---------- Transformación al formato del portal ---------- */
const transformar = (json) => {
  const c = json.current;
  const d = json.daily;
  const dias = d.time.map((fecha, i) => {
    const dia = {
      fecha,
      ...describir(d.weather_code[i]),
      max: redondear(d.temperature_2m_max[i]),
      min: redondear(d.temperature_2m_min[i]),
      probLluvia: redondear(d.precipitation_probability_max[i]),
      uv: redondear(d.uv_index_max?.[i]),
    };
    return { ...dia, recomendaciones: recomendaciones(dia) };
  });

  return {
    ciudad: config.ciudad,
    zonaHoraria: json.timezone,
    actual: {
      hora: c.time,
      temperatura: redondear(c.temperature_2m),
      sensacion: redondear(c.apparent_temperature),
      humedad: redondear(c.relative_humidity_2m),
      viento: redondear(c.wind_speed_10m),
      esDeDia: c.is_day === 1,
      ...describir(c.weather_code),
    },
    dias,
    fuente: 'Open-Meteo.com',
  };
};

/* ---------- Llamada HTTP con timeout ---------- */
const consultarOpenMeteo = async () => {
  if (config.simulado) {
    // Modo sin conexión: misma forma de respuesta que Open-Meteo
    const { respuestaEjemplo } = require('./clima.fixture');
    return { ...transformar(respuestaEjemplo()), fuente: 'Datos simulados (CLIMA_SIMULADO=true)' };
  }

  const params = new URLSearchParams({
    latitude: String(config.lat),
    longitude: String(config.lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max',
    timezone: config.zona,
    forecast_days: String(DIAS_PRONOSTICO),
  });

  let respuesta;
  try {
    respuesta = await fetch(`${URL_BASE}?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    const porTiempo = error.name === 'TimeoutError' || error.name === 'AbortError';
    debug('clima: fallo de red (%s) %s', error.name, error.message);
    throw ApiError.unavailable(porTiempo
      ? 'El servicio de clima tardó demasiado en responder.'
      : 'No se pudo conectar con el servicio de clima.');
  }

  let json;
  try {
    json = await respuesta.json();
  } catch {
    throw ApiError.badGateway('El servicio de clima respondió con un formato inesperado.');
  }

  if (!respuesta.ok) {
    // Open-Meteo responde { error: true, reason: "..." } cuando algo falla
    debug('clima: HTTP %d %s', respuesta.status, json?.reason);
    throw ApiError.badGateway(`El servicio de clima respondió con un error (${respuesta.status}).`);
  }

  validarRespuesta(json);
  return transformar(json);
};

/* ---------- Caché en memoria ---------- */
const cache = { datos: null, guardadoEn: 0, enCurso: null };

const obtenerPronostico = async ({ ahora = Date.now() } = {}) => {
  if (cache.datos && ahora - cache.guardadoEn < TTL_MS) {
    return { ...cache.datos, desactualizado: false, desdeCache: true };
  }

  // Si varias peticiones llegan al mismo tiempo, comparten una sola llamada externa
  if (!cache.enCurso) {
    cache.enCurso = consultarOpenMeteo()
      .then((datos) => {
        cache.datos = datos;
        cache.guardadoEn = Date.now();
        return datos;
      })
      .finally(() => { cache.enCurso = null; });
  }

  try {
    const datos = await cache.enCurso;
    return { ...datos, desactualizado: false, desdeCache: false };
  } catch (error) {
    if (cache.datos) {
      console.warn(`⚠ Clima: se usan datos guardados (${error.message})`);
      return { ...cache.datos, desactualizado: true, desdeCache: true };
    }
    throw error;
  }
};

/**
 * Pronóstico para una fecha (AAAA-MM-DD). Se usa en los avisos de eventos.
 * Si la fecha ya pasó o está a más de 16 días, responde disponible: false
 * con el motivo, porque no es un error del usuario.
 */
const pronosticoPara = async (fecha) => {
  const hoy = hoyEnZona();
  if (fecha < hoy) return { fecha, disponible: false, motivo: 'La fecha ya pasó.' };

  const datos = await obtenerPronostico();
  const dia = datos.dias.find((d) => d.fecha === fecha);
  if (!dia) {
    return { fecha, disponible: false, motivo: `El pronóstico está disponible hasta ${DIAS_PRONOSTICO} días antes.` };
  }
  return { fecha, disponible: true, ciudad: datos.ciudad, desactualizado: datos.desactualizado, ...dia };
};

const limpiarCache = () => { cache.datos = null; cache.guardadoEn = 0; cache.enCurso = null; };

module.exports = { validarRespuesta, transformar, obtenerPronostico, pronosticoPara, describir, recomendaciones, hoyEnZona, limpiarCache, TTL_MS };
