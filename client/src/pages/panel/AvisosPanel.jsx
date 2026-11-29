import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api/cliente';
import { useAuth } from '../../context/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosURL } from '../../hooks/useFiltrosURL';
import { useNotificar } from '../../components/Notificaciones';
import Paginacion from '../../components/Paginacion';
import Confirmar from '../../components/Confirmar';
import Icono from '../../components/Icono';
import { Cargando, ErrorMensaje, Vacio } from '../../components/Estados';
import { CATEGORIAS, fechaCorta, fechaEvento } from '../../utils/formato';

export default function AvisosPanel() {
  const { usuario, puede } = useAuth();
  const notificar = useNotificar();
  const { filtros, cambiar, pagina } = useFiltrosURL(['q', 'categoria']);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const params = { ...filtros, pagina, limite: 10 };
  const { datos, error, cargando, recargar } = useConsulta((s) => api.avisos(params, s), [JSON.stringify(params)]);

  // Mismas reglas que el backend: el admin todo, el personal solo lo suyo
  const esMio = (a) => a.autor?._id === usuario._id;
  const puedeEditar = (a) => puede('avisos:editar-todos') || (esMio(a) && puede('avisos:editar-propios'));
  const puedeEliminar = (a) => puede('avisos:eliminar-todos') || (esMio(a) && puede('avisos:eliminar-propios'));

  const eliminar = async () => {
    setEliminando(true);
    try {
      await api.eliminarAviso(porEliminar._id);
      notificar('Aviso eliminado.');
      setPorEliminar(null);
      recargar();
    } catch (err) {
      notificar(err.message, 'error');
    } finally {
      setEliminando(false);
    }
  };

  return (
    <>
      <header className="panel-cabecera">
        <div>
          <h1>Avisos</h1>
          <p>{puede('avisos:editar-todos') ? 'Puedes editar y eliminar todos los avisos.' : 'Puedes editar y eliminar los avisos que tú publicaste.'}</p>
        </div>
        <Link to="/panel/avisos/nuevo" className="btn btn-primario"><Icono nombre="mas" /> Nuevo aviso</Link>
      </header>

      <div className="filtros">
        <label className="filtro-busqueda">
          <span className="sr-only">Buscar</span>
          <Icono nombre="buscar" tamano={18} />
          <input type="search" placeholder="Buscar…" defaultValue={filtros.q} onKeyDown={(e) => e.key === 'Enter' && cambiar({ q: e.currentTarget.value.trim() })} onBlur={(e) => cambiar({ q: e.target.value.trim() })} />
        </label>
        <select aria-label="Categoría" value={filtros.categoria} onChange={(e) => cambiar({ categoria: e.target.value })}>
          <option value="">Todas las categorías</option>
          {Object.entries(CATEGORIAS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>

      <ErrorMensaje error={error} alReintentar={recargar} />
      {cargando && !datos && <Cargando />}
      {datos && (datos.data.length === 0 ? <Vacio titulo="No hay avisos con esos filtros." /> : (
        <div className={`tabla-contenedor ${cargando ? 'actualizando' : ''}`}>
          <table className="tabla">
            <thead>
              <tr><th>Aviso</th><th>Categoría</th><th>Evento</th><th>Autor</th><th><span className="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              {datos.data.map((a) => (
                <tr key={a._id}>
                  <td data-titulo="Aviso">
                    <Link to={`/avisos/${a._id}`} className="tabla-principal">{a.titulo}</Link>
                    <span className="tabla-secundario">Publicado {fechaCorta(a.createdAt)}{a.fijado && ' · Fijado'}</span>
                  </td>
                  <td data-titulo="Categoría"><span className={`insignia insignia-${a.categoria}`}>{CATEGORIAS[a.categoria]}</span></td>
                  <td data-titulo="Evento">{a.fechaEvento ? fechaEvento(a.fechaEvento, { day: 'numeric', month: 'short' }) : '—'}</td>
                  <td data-titulo="Autor">{a.autor?.nombre || '—'}{esMio(a) && <span className="tu"> (tú)</span>}</td>
                  <td className="tabla-acciones">
                    {puedeEditar(a) && <Link to={`/panel/avisos/${a._id}/editar`} className="btn-icono" aria-label={`Editar ${a.titulo}`}><Icono nombre="editar" tamano={18} /></Link>}
                    {puedeEliminar(a) && <button type="button" className="btn-icono peligro" onClick={() => setPorEliminar(a)} aria-label={`Eliminar ${a.titulo}`}><Icono nombre="borrar" tamano={18} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {datos && <Paginacion paginacion={datos.paginacion} etiqueta="avisos" alCambiar={(n) => cambiar({ pagina: String(n) }, { reiniciarPagina: false })} />}

      <Confirmar abierto={Boolean(porEliminar)} titulo="¿Eliminar este aviso?" alCancelar={() => setPorEliminar(null)} alConfirmar={eliminar} ocupado={eliminando}>
        <p>Se eliminará <strong>{porEliminar?.titulo}</strong>. Esta acción no se puede deshacer.</p>
      </Confirmar>
    </>
  );
}
