import { api } from '../api/cliente';
import { useConsulta } from '../hooks/useConsulta';
import IconoClima from './IconoClima';
import { soloFecha } from '../utils/formato';

/**
 * Pronóstico del clima para la fecha de un evento (GET /api/clima/:fecha).
 * Lo usan el detalle del aviso y el formulario del panel.
 */
export default function PronosticoEvento({ fecha, compacto = false }) {
  const dia = soloFecha(fecha);
  const { datos, error, cargando } = useConsulta((signal) => api.climaDe(dia, signal), [dia]);

  if (!dia) return null;
  if (cargando) return <div className="pronostico pronostico-cargando"><span className="spinner" /> Consultando pronóstico…</div>;
  if (error) return <div className="pronostico pronostico-nodisp">No se pudo consultar el pronóstico: {error.message}</div>;

  const p = datos.data;
  if (!p.disponible) {
    return <div className="pronostico pronostico-nodisp">Pronóstico del clima: {p.motivo}</div>;
  }

  return (
    <div className={`pronostico ${compacto ? 'compacto' : ''}`}>
      <IconoClima icono={p.icono} tamano={compacto ? 40 : 56} descripcion={p.descripcion} />
      <div>
        <p className="pronostico-titulo">Pronóstico para ese día</p>
        <p className="pronostico-valor">{p.descripcion} · {p.max}° / {p.min}° · lluvia {p.probLluvia}% · UV {p.uv ?? '—'}</p>
        {p.recomendaciones.length > 0 && (
          <ul className="pronostico-consejos">
            {p.recomendaciones.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
