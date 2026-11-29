import { api } from '../api/cliente';
import { useConsulta } from '../hooks/useConsulta';
import IconoClima from './IconoClima';
import Icono from './Icono';
import { diaSemana } from '../utils/formato';

/**
 * Clima actual de Cuernavaca y pronóstico de los próximos días.
 * Los datos vienen de Open-Meteo a través de GET /api/clima.
 * Si el servicio externo falla, el widget lo dice sin romper la página.
 */
export default function ClimaWidget({ dias = 5 }) {
  const { datos, error, cargando, recargar } = useConsulta((signal) => api.clima(signal));

  if (cargando) {
    return <section className="clima clima-cargando" aria-busy="true"><span className="spinner" /> Consultando el clima…</section>;
  }
  if (error) {
    return (
      <section className="clima clima-error" role="status">
        <p><Icono nombre="alerta" tamano={18} /> {error.message}</p>
        <button type="button" className="btn btn-sm btn-claro" onClick={recargar}>Reintentar</button>
      </section>
    );
  }

  const { actual, dias: pronostico, ciudad, desactualizado, fuente } = datos.data;
  const hoy = pronostico[0];

  return (
    <section className="clima" aria-labelledby="titulo-clima">
      <div className="clima-actual">
        <IconoClima icono={actual.icono} tamano={72} descripcion={actual.descripcion} />
        <div>
          <h2 id="titulo-clima" className="clima-ciudad">Clima en {ciudad}</h2>
          <p className="clima-temp">{actual.temperatura}°C</p>
          <p className="clima-desc">{actual.descripcion} · sensación {actual.sensacion}°</p>
          <p className="clima-datos">
            <span><Icono nombre="gota" tamano={14} /> {actual.humedad}% humedad</span>
            <span><Icono nombre="viento" tamano={14} /> {actual.viento} km/h</span>
          </p>
        </div>
      </div>

      {hoy?.recomendaciones?.length > 0 && (
        <ul className="clima-consejos">
          {hoy.recomendaciones.map((r) => <li key={r}>{r}</li>)}
        </ul>
      )}

      <ol className="clima-dias" aria-label="Pronóstico de los próximos días">
        {pronostico.slice(1, dias + 1).map((d) => (
          <li key={d.fecha}>
            <span className="clima-dia">{diaSemana(d.fecha)}</span>
            <IconoClima icono={d.icono} tamano={34} descripcion={d.descripcion} />
            <span className="clima-rango"><strong>{d.max}°</strong> {d.min}°</span>
            <span className="clima-lluvia" title="Probabilidad de lluvia">{d.probLluvia}%</span>
          </li>
        ))}
      </ol>
      <p className="clima-fuente">
        Fuente: {fuente}{desactualizado && ' · mostrando los últimos datos guardados'}
      </p>
    </section>
  );
}
