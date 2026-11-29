import { Link } from 'react-router';
import { api } from '../../api/cliente';
import { useConsulta } from '../../hooks/useConsulta';
import ClimaWidget from '../../components/ClimaWidget';
import AvisoTarjeta from '../../components/AvisoTarjeta';
import { Cargando, ErrorMensaje, Vacio } from '../../components/Estados';
import { soloFecha } from '../../utils/formato';

export default function Inicio() {
  const eventos = useConsulta((s) => api.avisos({ eventos: 'proximos', limite: 3 }, s));
  const recientes = useConsulta((s) => api.avisos({ limite: 3 }, s));
  const clima = useConsulta((s) => api.clima(s).catch(() => null));

  // Une cada evento con el pronóstico de su fecha (si está dentro de los 16 días)
  const pronosticoDe = (aviso) => clima.datos?.data.dias.find((d) => d.fecha === soloFecha(aviso.fechaEvento));

  return (
    <>
      <section className="hero">
        <div className="contenedor hero-interior">
          <div className="hero-texto">
            <p className="hero-etiqueta">Preescolar y primaria · Cuernavaca</p>
            <h1>Todo lo que pasa en el Colegio Tesla, en un solo lugar</h1>
            <p>Consulta los avisos para padres de familia, los próximos eventos con su pronóstico del clima y solicita informes de inscripción.</p>
            <div className="hero-acciones">
              <Link to="/avisos" className="btn btn-primario">Ver avisos</Link>
              <Link to="/contacto" className="btn btn-claro">Solicitar informes</Link>
            </div>
          </div>
          <ClimaWidget />
        </div>
      </section>

      <section className="contenedor seccion">
        <div className="seccion-cabecera">
          <h2>Próximos eventos</h2>
          <Link to="/eventos">Ver todos</Link>
        </div>
        {eventos.cargando && <Cargando />}
        <ErrorMensaje error={eventos.error} alReintentar={eventos.recargar} />
        {eventos.datos && (eventos.datos.data.length === 0
          ? <Vacio titulo="No hay eventos próximos por ahora." />
          : (
            <div className="rejilla">
              {eventos.datos.data.map((a) => <AvisoTarjeta key={a._id} aviso={a} pronostico={pronosticoDe(a)} />)}
            </div>
          ))}
      </section>

      <section className="contenedor seccion">
        <div className="seccion-cabecera">
          <h2>Avisos recientes</h2>
          <Link to="/avisos">Ver todos</Link>
        </div>
        {recientes.cargando && <Cargando />}
        <ErrorMensaje error={recientes.error} alReintentar={recientes.recargar} />
        {recientes.datos && (
          <div className="rejilla">
            {recientes.datos.data.map((a) => <AvisoTarjeta key={a._id} aviso={a} />)}
          </div>
        )}
      </section>
    </>
  );
}
