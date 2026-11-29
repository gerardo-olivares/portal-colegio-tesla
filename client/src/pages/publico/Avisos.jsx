import { useEffect, useState } from 'react';
import { api } from '../../api/cliente';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosURL } from '../../hooks/useFiltrosURL';
import AvisoTarjeta from '../../components/AvisoTarjeta';
import Paginacion from '../../components/Paginacion';
import Icono from '../../components/Icono';
import { Cargando, ErrorMensaje, Vacio } from '../../components/Estados';
import { CATEGORIAS, soloFecha } from '../../utils/formato';

/**
 * Lista pública de avisos con búsqueda, filtros y paginación.
 * La misma página sirve para /avisos y /eventos (modo "eventos").
 */
export default function Avisos({ modo = 'avisos' }) {
  const esEventos = modo === 'eventos';
  const { filtros, cambiar, limpiar, pagina } = useFiltrosURL(['q', 'categoria', 'eventos', 'orden']);
  const [texto, setTexto] = useState(filtros.q);

  useEffect(() => { setTexto(filtros.q); }, [filtros.q]);

  // Espera 400 ms después de teclear antes de buscar (evita una petición por letra)
  useEffect(() => {
    const t = setTimeout(() => { if (texto !== filtros.q) cambiar({ q: texto.trim() }); }, 400);
    return () => clearTimeout(t);
  }, [texto]); // eslint-disable-line react-hooks/exhaustive-deps

  const params = {
    ...filtros,
    eventos: esEventos ? (filtros.eventos || 'proximos') : filtros.eventos,
    pagina,
    limite: 9,
  };
  const { datos, error, cargando, recargar } = useConsulta((s) => api.avisos(params, s), [JSON.stringify(params)]);
  const clima = useConsulta((s) => (esEventos ? api.clima(s).catch(() => null) : Promise.resolve(null)), [esEventos]);
  const pronosticoDe = (a) => a.fechaEvento && clima.datos?.data.dias.find((d) => d.fecha === soloFecha(a.fechaEvento));

  const hayFiltros = Object.values(filtros).some(Boolean);

  return (
    <div className="contenedor seccion">
      <header className="pagina-cabecera">
        <h1>{esEventos ? 'Eventos' : 'Avisos para padres de familia'}</h1>
        <p>{esEventos ? 'Fechas importantes del colegio con el pronóstico del clima para cada día.' : 'Comunicados de la dirección, eventos y recordatorios.'}</p>
      </header>

      <form className="filtros" role="search" onSubmit={(e) => { e.preventDefault(); cambiar({ q: texto.trim() }); }}>
        <label className="filtro-busqueda">
          <span className="sr-only">Buscar avisos</span>
          <Icono nombre="buscar" tamano={18} />
          <input type="search" placeholder="Buscar por título o contenido…" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={60} />
        </label>
        <label>
          <span className="sr-only">Categoría</span>
          <select value={filtros.categoria} onChange={(e) => cambiar({ categoria: e.target.value })}>
            <option value="">Todas las categorías</option>
            {Object.entries(CATEGORIAS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        {esEventos ? (
          <label>
            <span className="sr-only">Mostrar</span>
            <select value={filtros.eventos || 'proximos'} onChange={(e) => cambiar({ eventos: e.target.value })}>
              <option value="proximos">Próximos</option>
              <option value="pasados">Pasados</option>
            </select>
          </label>
        ) : (
          <label>
            <span className="sr-only">Orden</span>
            <select value={filtros.orden} onChange={(e) => cambiar({ orden: e.target.value })}>
              <option value="">Más recientes</option>
              <option value="antiguos">Más antiguos</option>
            </select>
          </label>
        )}
        {hayFiltros && <button type="button" className="btn btn-secundario btn-sm" onClick={() => { setTexto(''); limpiar(); }}>Limpiar</button>}
      </form>

      <ErrorMensaje error={error} alReintentar={recargar} />
      {cargando && !datos && <Cargando />}
      {datos && (
        <div className={cargando ? 'actualizando' : ''}>
          {datos.data.length === 0 ? (
            <Vacio titulo="No encontramos avisos con esos filtros.">
              {hayFiltros && <button type="button" className="btn btn-secundario btn-sm" onClick={() => { setTexto(''); limpiar(); }}>Quitar filtros</button>}
            </Vacio>
          ) : (
            <div className="rejilla">
              {datos.data.map((a) => <AvisoTarjeta key={a._id} aviso={a} pronostico={esEventos ? pronosticoDe(a) : null} />)}
            </div>
          )}
          <Paginacion paginacion={datos.paginacion} etiqueta={esEventos ? 'eventos' : 'avisos'} alCambiar={(n) => { cambiar({ pagina: String(n) }, { reiniciarPagina: false }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
        </div>
      )}
    </div>
  );
}
