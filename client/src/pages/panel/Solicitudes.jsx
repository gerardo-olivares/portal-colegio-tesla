import { Link } from 'react-router';
import { api } from '../../api/cliente';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosURL } from '../../hooks/useFiltrosURL';
import Paginacion from '../../components/Paginacion';
import Icono from '../../components/Icono';
import { Cargando, ErrorMensaje, Vacio } from '../../components/Estados';
import { ESTADOS, NIVELES, fechaCorta } from '../../utils/formato';

export default function Solicitudes() {
  const { filtros, cambiar, limpiar, pagina } = useFiltrosURL(['estado', 'nivel', 'q', 'desde', 'hasta', 'orden']);
  const params = { ...filtros, pagina, limite: 10 };
  const { datos, error, cargando, recargar } = useConsulta((s) => api.solicitudes(params, s), [JSON.stringify(params)]);
  const resumen = datos?.resumen;

  return (
    <>
      <header className="panel-cabecera">
        <div>
          <h1>Solicitudes de informes</h1>
          <p>Mensajes que envían las familias desde el formulario de contacto.</p>
        </div>
      </header>

      <div className="pestanas" role="tablist" aria-label="Estado">
        {[['', 'Todas'], ...Object.entries(ESTADOS)].map(([v, t]) => (
          <button key={v || 'todas'} type="button" role="tab" aria-selected={filtros.estado === v} className={`pestana ${filtros.estado === v ? 'activa' : ''}`} onClick={() => cambiar({ estado: v })}>
            {t}{v && resumen && <span className="contador">{resumen[v]}</span>}
          </button>
        ))}
      </div>

      <div className="filtros">
        <label className="filtro-busqueda">
          <span className="sr-only">Buscar</span>
          <Icono nombre="buscar" tamano={18} />
          <input type="search" placeholder="Nombre, correo o mensaje…" defaultValue={filtros.q} onKeyDown={(e) => e.key === 'Enter' && cambiar({ q: e.currentTarget.value.trim() })} onBlur={(e) => cambiar({ q: e.target.value.trim() })} />
        </label>
        <select aria-label="Nivel" value={filtros.nivel} onChange={(e) => cambiar({ nivel: e.target.value })}>
          <option value="">Todos los niveles</option>
          {Object.entries(NIVELES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
        <label className="filtro-fecha">Desde <input type="date" value={filtros.desde} onChange={(e) => cambiar({ desde: e.target.value })} /></label>
        <label className="filtro-fecha">Hasta <input type="date" value={filtros.hasta} onChange={(e) => cambiar({ hasta: e.target.value })} /></label>
        <select aria-label="Orden" value={filtros.orden} onChange={(e) => cambiar({ orden: e.target.value })}>
          <option value="">Más recientes</option>
          <option value="antiguos">Más antiguas</option>
          <option value="nombre">Por nombre</option>
        </select>
        {Object.values(filtros).some(Boolean) && <button type="button" className="btn btn-secundario btn-sm" onClick={limpiar}>Limpiar</button>}
      </div>

      <ErrorMensaje error={error} alReintentar={recargar} />
      {cargando && !datos && <Cargando />}
      {datos && (datos.data.length === 0 ? <Vacio titulo="No hay solicitudes con esos filtros." /> : (
        <div className={`tabla-contenedor ${cargando ? 'actualizando' : ''}`}>
          <table className="tabla">
            <thead><tr><th>Familia</th><th>Nivel</th><th>Recibida</th><th>Estado</th><th><span className="sr-only">Abrir</span></th></tr></thead>
            <tbody>
              {datos.data.map((s) => (
                <tr key={s._id}>
                  <td data-titulo="Familia">
                    <Link to={`/panel/solicitudes/${s._id}`} className="tabla-principal">{s.nombre}</Link>
                    <span className="tabla-secundario">{s.email}</span>
                  </td>
                  <td data-titulo="Nivel">{NIVELES[s.nivel]}</td>
                  <td data-titulo="Recibida">{fechaCorta(s.createdAt)}</td>
                  <td data-titulo="Estado"><span className={`estado-sol estado-${s.estado}`}>{ESTADOS[s.estado]}</span></td>
                  <td className="tabla-acciones">
                    <Link to={`/panel/solicitudes/${s._id}`} className="btn-icono" aria-label={`Abrir solicitud de ${s.nombre}`}><Icono nombre="flechaDer" tamano={18} /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {datos && <Paginacion paginacion={datos.paginacion} etiqueta="solicitudes" alCambiar={(n) => cambiar({ pagina: String(n) }, { reiniciarPagina: false })} />}
    </>
  );
}
