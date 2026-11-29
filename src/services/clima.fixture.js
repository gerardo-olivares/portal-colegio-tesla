/**
 * Respuesta de ejemplo con el mismo formato que devuelve Open-Meteo.
 * Se usa en las pruebas automáticas y en el modo simulado
 * (CLIMA_SIMULADO=true), útil para trabajar sin conexión a internet.
 * Las fechas se generan a partir de hoy.
 */
const respuestaEjemplo = (hoy = new Date()) => {
  const dias = 16;
  const fechas = Array.from({ length: dias }, (_, i) => {
    const d = new Date(hoy);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
  const patron = (valores) => fechas.map((_, i) => valores[i % valores.length]);

  return {
    latitude: 18.92,
    longitude: -99.22,
    timezone: 'America/Mexico_City',
    current_units: { temperature_2m: '°C', relative_humidity_2m: '%', wind_speed_10m: 'km/h' },
    current: {
      time: `${fechas[0]}T12:00`,
      interval: 900,
      temperature_2m: 24.6,
      apparent_temperature: 24.1,
      relative_humidity_2m: 41,
      weather_code: 1,
      wind_speed_10m: 7.9,
      is_day: 1,
    },
    daily_units: { temperature_2m_max: '°C', precipitation_probability_max: '%' },
    daily: {
      time: fechas,
      weather_code: patron([1, 2, 3, 61, 0, 80, 2, 95]),
      temperature_2m_max: patron([26.1, 27.4, 25.2, 23.8, 28.3, 24.5, 26.9, 22.7]),
      temperature_2m_min: patron([11.2, 12.0, 12.6, 13.1, 10.4, 12.8, 11.7, 13.5]),
      precipitation_probability_max: patron([5, 10, 25, 70, 0, 55, 15, 85]),
      uv_index_max: patron([8.4, 8.1, 7.2, 5.5, 8.9, 6.3, 8.0, 4.8]),
    },
  };
};

module.exports = { respuestaEjemplo };
