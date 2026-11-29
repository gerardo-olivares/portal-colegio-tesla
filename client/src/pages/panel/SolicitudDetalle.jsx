import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api/cliente';
import { useAuth } from '../../context/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { useNotificar } from '../../components/Notificaciones';
import Confirmar from '../../components/Confirmar';
import Icono from '../../components/Icono';
import { Cargando, ErrorMensaje } from '../../components/Estados';
import { ESTADOS, NIVELES, fechaHora } from '../../utils/formato';

/* Ruta dinámica /panel/solicitudes/:id */
export default function SolicitudDetalle() {
  const { id } = useParams();
  const navegar = useNavigate();
  const notificar = useNotificar();
  const { puede } = useAuth();
  const { datos, error, cargando } = useConsulta((s) => api.solicitud(id, s), [id]);

  const [solicitud, setSolicitud] = useState(null);
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    if (datos) { setSolicitud(datos.data); setNotas(datos.data.notas || ''); }
  }, [datos]);

  const guardar = async (cambios, mensaje) => {
    setGuardando(true);
    try {
      const { data } = await api.actualizarSolicitud(id, cambios);
      setSolicitud(data);
      notificar(mensaje);
    } catch (err) {
      notificar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    setGuardando(true);
    try {
      await api.eliminarSolicitud(id);
      notificar('Solicitud eliminada.');
      navegar('/panel/solicitudes', { replace: true });
    } catch (err) {
      notificar(err.message, 'error');
      setGuardando(false);
    }
  };

  if (cargando) return <Cargando />;
  if (error) return <><Link to="/panel/solicitudes" className="volver"><Icono nombre="flechaIzq" tamano={16} /> Solicitudes</Link><ErrorMensaje error={error} /></>;
  if (!solicitud) return null;

  return (
    <>
      <header className="panel-cabecera">
        <div>
          <Link to="/panel/solicitudes" className="volver"><Icono nombre="flechaIzq" tamano={16} /> Solicitudes</Link>
          <h1>{solicitud.nombre}</h1>
          <p>Recibida el {fechaHora(solicitud.createdAt)}</p>
        </div>
        <span className={`estado-sol estado-${solicitud.estado} grande`}>{ESTADOS[solicitud.estado]}</span>
      </header>

      <div className="detalle-solicitud">
        <section className="tarjeta">
          <h2 className="tarjeta-titulo">Mensaje</h2>
          <p className="mensaje-solicitud">{solicitud.mensaje}</p>
          <dl className="datos-lista">
            <div><dt>Correo</dt><dd><a href={`mailto:${solicitud.email}`}><Icono nombre="correo" tamano={16} /> {solicitud.email}</a></dd></div>
            <div><dt>Teléfono</dt><dd>{solicitud.telefono ? <a href={`tel:${solicitud.telefono.replace(/\s/g, '')}`}><Icono nombre="telefono" tamano={16} /> {solicitud.telefono}</a> : '—'}</dd></div>
            <div><dt>Nivel de interés</dt><dd>{NIVELES[solicitud.nivel]}</dd></div>
            {solicitud.atendidaPor && <div><dt>Última actualización</dt><dd>{solicitud.atendidaPor.nombre} · {fechaHora(solicitud.updatedAt)}</dd></div>}
          </dl>
        </section>

        <section className="tarjeta">
          <h2 className="tarjeta-titulo">Seguimiento</h2>
          {puede('solicitudes:actualizar') && (
            <>
              <p className="campo-etiqueta">Cambiar estado</p>
              <div className="botones-estado">
                {Object.entries(ESTADOS).map(([v, t]) => (
                  <button key={v} type="button" className={`btn btn-sm ${solicitud.estado === v ? 'btn-primario' : 'btn-secundario'}`} disabled={guardando || solicitud.estado === v} onClick={() => guardar({ estado: v }, `Marcada como ${t.toLowerCase()}.`)}>
                    {t}
                  </button>
                ))}
              </div>
              <form className="formulario" onSubmit={(e) => { e.preventDefault(); guardar({ notas: notas.trim() }, 'Notas guardadas.'); }}>
                <div className="campo">
                  <label htmlFor="notas">Notas internas</label>
                  <textarea id="notas" rows={4} value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={1000} placeholder="Ej. Se le enviaron costos por correo; agendar visita." />
                  <p className="campo-ayuda">Solo las ve el personal del colegio.</p>
                </div>
                <button type="submit" className="btn btn-primario btn-sm" disabled={guardando || notas === (solicitud.notas || '')}>Guardar notas</button>
              </form>
            </>
          )}
          {puede('solicitudes:eliminar') && (
            <div className="zona-peligro">
              <button type="button" className="btn btn-peligro-borde btn-sm" onClick={() => setConfirmar(true)}><Icono nombre="borrar" tamano={16} /> Eliminar solicitud</button>
            </div>
          )}
        </section>
      </div>

      <Confirmar abierto={confirmar} titulo="¿Eliminar esta solicitud?" alCancelar={() => setConfirmar(false)} alConfirmar={eliminar} ocupado={guardando}>
        <p>Se eliminará la solicitud de <strong>{solicitud.nombre}</strong>.</p>
      </Confirmar>
    </>
  );
}
