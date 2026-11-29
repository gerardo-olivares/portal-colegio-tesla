import { Link } from 'react-router';
import { api } from '../../api/cliente';
import { useAuth } from '../../context/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import ClimaWidget from '../../components/ClimaWidget';
import Icono from '../../components/Icono';
import { cuandoEs, fechaEvento } from '../../utils/formato';

export default function Resumen() {
  const { usuario, puede } = useAuth();
  const avisos = useConsulta((s) => api.avisos({ limite: 1 }, s));
  const eventos = useConsulta((s) => api.avisos({ eventos: 'proximos', limite: 4 }, s));
  const solicitudes = useConsulta((s) => (puede('solicitudes:ver') ? api.solicitudes({ limite: 1 }, s) : Promise.resolve(null)));
  const usuarios = useConsulta((s) => (puede('usuarios:gestionar') ? api.usuarios({ limite: 1, activo: 'true' }, s) : Promise.resolve(null)));

  const tarjetas = [
    { titulo: 'Avisos publicados', valor: avisos.datos?.paginacion.total, a: '/panel/avisos', icono: 'aviso' },
    { titulo: 'Eventos próximos', valor: eventos.datos?.paginacion.total, a: '/eventos', icono: 'calendario' },
    puede('solicitudes:ver') && { titulo: 'Solicitudes nuevas', valor: solicitudes.datos?.resumen.nueva, a: '/panel/solicitudes?estado=nueva', icono: 'bandeja', destacar: true },
    puede('usuarios:gestionar') && { titulo: 'Usuarios activos', valor: usuarios.datos?.paginacion.total, a: '/panel/usuarios', icono: 'usuarios' },
  ].filter(Boolean);

  return (
    <>
      <header className="panel-cabecera">
        <div>
          <h1>Hola, {usuario.nombre.split(' ')[0]}</h1>
          <p>Este es el resumen del portal.</p>
        </div>
        {puede('avisos:crear') && <Link to="/panel/avisos/nuevo" className="btn btn-primario"><Icono nombre="mas" /> Nuevo aviso</Link>}
      </header>

      <div className="estadisticas">
        {tarjetas.map((t) => (
          <Link key={t.titulo} to={t.a} className={`estadistica ${t.destacar ? 'destacada' : ''}`}>
            <Icono nombre={t.icono} tamano={26} />
            <span className="estadistica-valor">{t.valor ?? '—'}</span>
            <span className="estadistica-titulo">{t.titulo}</span>
          </Link>
        ))}
      </div>

      <div className="resumen-rejilla">
        <ClimaWidget dias={6} />
        <section className="tarjeta">
          <h2 className="tarjeta-titulo">Agenda de eventos</h2>
          {eventos.datos?.data.length === 0 && <p>No hay eventos próximos.</p>}
          <ul className="agenda">
            {eventos.datos?.data.map((e) => (
              <li key={e._id}>
                <span className="agenda-cuando">{cuandoEs(e.fechaEvento)}</span>
                <Link to={`/avisos/${e._id}`}>{e.titulo}</Link>
                <span className="agenda-fecha">{fechaEvento(e.fechaEvento)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
